package com.pms.player.achievement

import com.pms.common.constant.SERVICE_ZONE
import com.pms.document.DocumentRepository
import com.pms.player.ExpEvent
import com.pms.player.ExpEventRepository
import com.pms.player.ExpService
import com.pms.player.LevelPolicy
import com.pms.player.PlayerProfile
import com.pms.player.PlayerRecord
import com.pms.project.ProjectRepository
import com.pms.project.ProjectStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.time.LocalDate

/**
 * 업적 판정과 지급.
 *
 * 호출자가 계정을 잠근 트랜잭션 안에서만 부른다. 그래야 동시 조회가 같은 업적을 두 번 지급하지 않는다.
 */
@Service
@Transactional(propagation = Propagation.MANDATORY)
class AchievementService(
    private val userAchievementRepository: UserAchievementRepository,
    private val expEventRepository: ExpEventRepository,
    private val projectRepository: ProjectRepository,
    private val documentRepository: DocumentRepository,
    private val expService: ExpService,
    private val clock: Clock,
) {

    /**
     * @property earned 획득순
     * @property activeEvents 계산에 쓴 회수되지 않은 이력 (다시 조회하지 않도록 넘긴다)
     */
    data class State(val earned: List<UserAchievement>, val record: PlayerRecord, val activeEvents: List<ExpEvent>)

    /**
     * @property currentValues 판정 전에 미획득이던 업적의 기준별 현재값
     */
    data class Judgement(val state: State, val currentValues: Map<AchievementMetric, Int>)

    /** 판정 없이 현재 상태만 읽는다 */
    fun load(userId: Long): State {
        val events = expEventRepository.findByUserIdAndRevokedAtIsNull(userId)
        return State(
            earned = userAchievementRepository.findByUserIdOrderByEarnedAtAscIdAsc(userId),
            record = PlayerRecord.from(events, today()),
            activeEvents = events,
        )
    }

    /**
     * 새로 달성한 업적을 저장하고 보상을 준다.
     * 계정의 첫 판정에서는 알림 없이 지급한다.
     */
    fun judge(profile: PlayerProfile): Judgement {
        val userId = profile.userId
        val today = today()
        val earned = userAchievementRepository.findByUserIdOrderByEarnedAtAscIdAsc(userId).toMutableList()
        val events = expEventRepository.findByUserIdAndRevokedAtIsNull(userId).toMutableList()
        val before = PlayerRecord.from(events, today)

        // 미획득 업적에 필요한 값만 센다 (프로젝트·문서는 다 받으면 조회하지 않는다)
        val unearned = Achievement.entries - earned.map { it.code }.toSet()
        val values = unearned.map { it.metric }.distinct().associateWith { valueOf(it, before) }

        val first = !profile.achievementsJudged
        val now = clock.instant()
        unearned.filter { values.getValue(it.metric) >= it.target }.forEach { achievement ->
            val saved = userAchievementRepository.save(
                UserAchievement(userId, achievement, earnedAt = now, seenAt = now.takeIf { first })
            )
            earned += saved
            val reward = achievement.reward
            if (reward is Reward.Exp) {
                events += expService.grantAchievement(
                    userId, requireNotNull(saved.id), achievement.displayName, reward.amount, silent = first,
                )
            }
        }

        val after = PlayerRecord.from(events, today)
        if (first) {
            // 안 본 레벨업이 없었다면 보상 EXP로 오른 레벨도 확인한 것으로 둔다.
            // 이미 있었다면 그대로 두어 알림이 사라지지 않게 한다.
            if (profile.seenLevel >= LevelPolicy.progressOf(before.totalExp).level) {
                profile.acknowledgeLevel(LevelPolicy.progressOf(after.totalExp).level)
            }
            profile.markAchievementsJudged(now)
        }
        return Judgement(State(earned, after, events), values)
    }

    private fun valueOf(metric: AchievementMetric, record: PlayerRecord): Int = when (metric) {
        AchievementMetric.TICKET -> record.ticketCount
        AchievementMetric.STREAK -> record.streak.longest
        AchievementMetric.MILESTONE -> record.milestoneCount
        AchievementMetric.ON_TIME -> record.onTimeCount
        AchievementMetric.URGENT -> record.urgentCount
        AchievementMetric.WEEKEND -> record.weekendCount
        AchievementMetric.NIGHT -> record.nightCount
        // 프로젝트와 문서에는 소유자가 없어 모든 계정에 전체 개수를 적용한다
        AchievementMetric.PROJECT -> projectRepository.countByStatus(ProjectStatus.COMPLETED).toInt()
        AchievementMetric.DOCUMENT -> documentRepository.countInActiveProjects().toInt()
    }

    private fun today(): LocalDate = LocalDate.ofInstant(clock.instant(), SERVICE_ZONE)
}
