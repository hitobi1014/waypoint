package com.pms.player.quest

import com.pms.document.DocumentRepository
import com.pms.player.ExpEvent
import com.pms.player.ExpService
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional
import java.time.Clock

/**
 * 주간 퀘스트 판정과 지급.
 *
 * 호출자가 계정을 잠근 트랜잭션 안에서만 부른다. 그래야 동시 조회가 같은 퀘스트를 두 번 지급하지 않는다.
 */
@Service
@Transactional(propagation = Propagation.MANDATORY)
class QuestService(
    private val userQuestRepository: UserQuestRepository,
    private val featureLaunchRepository: FeatureLaunchRepository,
    private val documentRepository: DocumentRepository,
    private val expService: ExpService,
    private val clock: Clock,
) {

    /**
     * @property quests 지난주 이후의 달성 기록과 안 본 기록 (달성순)
     * @property currentValues 이번 주 미달성이던 퀘스트의 현재값
     * @property grantedEvents 이번 판정에서 지급한 EXP 이력
     */
    data class Judgement(
        val week: QuestWeek,
        val quests: List<UserQuest>,
        val currentValues: Map<Quest, Int>,
        val grantedEvents: List<ExpEvent>,
    )

    /** 판정 없이 읽는다. 안 본 알림이 들어 있다 */
    fun load(userId: Long): List<UserQuest> =
        userQuestRepository.findRecentOrUnseen(userId, QuestWeek.of(clock.instant()).previous().start)

    /**
     * 지난주와 이번 주를 판정한다. 출시한 주보다 앞선 주는 지급하지 않는다.
     *
     * @param activeEvents 이 계정의 회수되지 않은 이력
     */
    fun judge(userId: Long, activeEvents: List<ExpEvent>): Judgement {
        val now = clock.instant()
        val thisWeek = QuestWeek.of(now)
        val quests = load(userId).toMutableList()
        // 출시 기록이 없으면 지급하지 않는다
        val firstWeek = featureLaunchRepository.findByIdOrNull(FeatureLaunch.WEEKLY_QUEST)
            ?.let { QuestWeek.of(it.launchedAt) }

        fun payable(week: QuestWeek) = firstWeek != null && week.start >= firstWeek.start
        val done = quests.map { it.weekStart to it.code }.toSet()
        val candidates = listOf(thisWeek.previous(), thisWeek)
            // 이번 주는 지급 대상이 아니어도 진행률을 보여줘야 한다
            .filter { it == thisWeek || payable(it) }
            .flatMap { week -> week.quests().filter { (week.start to it) !in done }.map { week to it } }

        // 문서 퀘스트가 남아 있을 때만 문서를 조회한다
        val documentWeeks = candidates.filter { it.second == Quest.DOCUMENT_1 }.map { it.first.from }
        val documentCreatedAt = documentWeeks.minOrNull()
            ?.let { documentRepository.findCreatedTimesInActiveProjects(it) }
            .orEmpty()

        val currentValues = mutableMapOf<Quest, Int>()
        val granted = mutableListOf<ExpEvent>()
        candidates.forEach { (week, quest) ->
            val value = QuestCounter.count(quest, week, activeEvents, documentCreatedAt)
            if (week == thisWeek) currentValues[quest] = value
            if (value >= quest.target && payable(week)) {
                val saved = userQuestRepository.save(UserQuest(userId, week.start, quest, completedAt = now))
                quests += saved
                granted += expService.grantQuest(userId, requireNotNull(saved.id), quest.displayName, quest.rewardExp)
            }
        }
        return Judgement(thisWeek, quests, currentValues, granted)
    }
}
