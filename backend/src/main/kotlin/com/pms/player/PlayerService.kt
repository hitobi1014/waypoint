package com.pms.player

import com.pms.auth.repository.UserRepository
import com.pms.common.constant.SERVICE_ZONE
import com.pms.common.exception.InvalidInputException
import com.pms.common.exception.UnauthorizedException
import com.pms.player.achievement.Achievement
import com.pms.player.achievement.AchievementService
import com.pms.player.achievement.ItemCode
import com.pms.player.achievement.ItemSlot
import com.pms.player.achievement.Reward
import com.pms.player.dto.AchievementResponse
import com.pms.player.dto.EquipmentResponse
import com.pms.player.dto.TitleResponse
import com.pms.player.dto.UnseenAchievement
import com.pms.player.dto.UpdateEquipmentRequest
import com.pms.player.dto.ActivityDayResponse
import com.pms.player.dto.ExpEventResponse
import com.pms.player.dto.PlayerStatsResponse
import com.pms.player.dto.QuestResponse
import com.pms.player.dto.UnseenQuest
import com.pms.player.dto.WeekRecordResponse
import com.pms.player.dto.WeeklyQuestsResponse
import com.pms.player.quest.QuestService
import com.pms.player.quest.QuestWeek
import com.pms.player.quest.UserQuest
import com.pms.player.quest.UserQuestRepository
import com.pms.player.dto.UnseenLevelUp
import com.pms.player.dto.UpdatePlayerSettingsRequest
import org.springframework.data.domain.Limit
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate

/**
 * 게임화 조회와 설정. 모든 값은 인자로 받은 계정의 데이터에서만 계산한다.
 */
@Service
@Transactional(readOnly = true)
class PlayerService(
    private val expEventRepository: ExpEventRepository,
    private val playerProfileRepository: PlayerProfileRepository,
    private val userRepository: UserRepository,
    private val achievementService: AchievementService,
    private val questService: QuestService,
    private val userQuestRepository: UserQuestRepository,
    private val clock: Clock,
) {

    /** 새로 달성한 업적을 판정한 뒤의 값으로 응답한다 (조회지만 저장이 일어난다) */
    @Transactional
    fun getStats(userId: Long): PlayerStatsResponse {
        val profile = lockProfile(userId)
        // 업적을 먼저 판정한다. 첫 판정의 알림 없는 보상이 끝난 뒤에 퀘스트 보상이 알림이 된다
        val achievements = achievementService.judge(profile).state
        val quests = questService.judge(userId, achievements.activeEvents)
        // 이번에 받은 퀘스트 EXP는 누적 EXP만 바꾼다
        val record = achievements.record.copy(
            totalExp = achievements.record.totalExp + quests.grantedEvents.sumOf { it.amount },
        )
        return toStats(profile, achievements.copy(record = record), quests.quests)
    }

    /** 이번 주 퀘스트. 지난주까지 판정한 뒤 응답한다 */
    @Transactional
    fun getQuests(userId: Long): WeeklyQuestsResponse {
        lockProfile(userId)
        val judgement = questService.judge(userId, expEventRepository.findByUserIdAndRevokedAtIsNull(userId))
        val week = judgement.week
        val completed = judgement.quests.filter { it.weekStart == week.start }.associateBy { it.code }
        return WeeklyQuestsResponse(
            weekStart = week.start,
            weekEnd = week.end,
            quests = week.quests().map {
                QuestResponse.of(it, completed[it]?.completedAt, judgement.currentValues[it] ?: 0)
            },
        )
    }

    /** 최근 [weeks]주의 기록 (최신 주 먼저). 판정은 하지 않는다 */
    fun getWeeklyRecords(userId: Long, weeks: Int): List<WeekRecordResponse> {
        val thisWeek = QuestWeek.of(clock.instant())
        val range = generateSequence(thisWeek) { it.previous() }.take(weeks).toList()
        return WeeklyRecords.of(
            weeks = range,
            activeEvents = expEventRepository.findByUserIdAndRevokedAtIsNull(userId),
            quests = userQuestRepository.findByUserIdAndWeekStartGreaterThanEqual(userId, range.last().start),
        )
    }

    /** 이미 확인했거나 내 것이 아닌 id는 무시한다 */
    @Transactional
    fun acknowledgeQuests(userId: Long, ids: List<Long>) {
        lockProfile(userId)
        val now = clock.instant()
        userQuestRepository.findByUserIdAndIdIn(userId, ids).forEach { it.markSeen(now) }
    }

    /** 도감. 선언 순서대로 응답한다 */
    @Transactional
    fun getAchievements(userId: Long): List<AchievementResponse> {
        val judgement = achievementService.judge(lockProfile(userId))
        val earnedAt = judgement.state.earned.associate { it.code to it.earnedAt }
        return Achievement.entries.map {
            AchievementResponse.of(it, earnedAt[it], judgement.currentValues[it.metric] ?: 0)
        }
    }

    /** 착용 전체를 교체한다. null은 해제 */
    @Transactional
    fun updateEquipment(userId: Long, request: UpdateEquipmentRequest): PlayerStatsResponse {
        val profile = lockProfile(userId)
        val state = achievementService.load(userId)
        val earned = state.earned.map { it.code }

        val title = request.titleCode?.let { code ->
            earned.firstOrNull { it.name == code && it.reward is Reward.Title }
                ?: throw InvalidInputException("획득하지 않은 칭호입니다: $code")
        }
        val ownedItems = earned.mapNotNull { (it.reward as? Reward.Item)?.itemCode }.toSet()
        fun validated(item: ItemCode?, slot: ItemSlot): ItemCode? {
            if (item == null) return null
            if (item.slot != slot) throw InvalidInputException("${item.displayName}은(는) 착용할 수 없는 부위입니다")
            if (item !in ownedItems) throw InvalidInputException("획득하지 않은 아이템입니다: ${item.name}")
            return item
        }

        profile.equip(
            title = title,
            head = validated(request.head, ItemSlot.HEAD),
            face = validated(request.face, ItemSlot.FACE),
            hand = validated(request.hand, ItemSlot.HAND),
        )
        return toStats(profile, state, questService.load(userId))
    }

    /** 이미 확인했거나 획득하지 않은 code는 무시한다 */
    @Transactional
    fun acknowledgeAchievements(userId: Long, codes: List<String>) {
        lockProfile(userId)
        val now = clock.instant()
        val requested = codes.toSet()
        achievementService.load(userId).earned
            .filter { it.code.name in requested }
            .forEach { it.markSeen(now) }
    }

    /**
     * 날짜별 완료 수 (활동 잔디)
     * @param weeks 오늘이 속한 주를 포함한 주 수 (주의 시작은 월요일)
     */
    fun getActivity(userId: Long, weeks: Int): List<ActivityDayResponse> {
        val firstDay = today().with(DayOfWeek.MONDAY).minusWeeks(weeks - 1L)
        return expEventRepository.findCompletionTimes(userId, firstDay.atStartOfDay(SERVICE_ZONE).toInstant())
            .groupingBy { it.toServiceDate() }
            .eachCount()
            .toSortedMap()
            .map { (date, count) -> ActivityDayResponse(date, count) }
    }

    fun getExpEvents(userId: Long, limit: Int): List<ExpEventResponse> =
        expEventRepository.findRecent(userId, Limit.of(limit)).map { ExpEventResponse.from(it) }

    /**
     * 레벨업 알림 확인.
     * 이미 본 레벨 이하는 변화 없이 성공한다 (회수로 현재 레벨이 내려간 뒤의 재요청 포함).
     */
    @Transactional
    fun acknowledgeLevelUp(userId: Long, level: Int) {
        val profile = lockProfile(userId)
        if (level <= profile.seenLevel) return

        val currentLevel = levelProgress(userId).level
        if (level > currentLevel) {
            throw InvalidInputException("현재 레벨($currentLevel)보다 높은 레벨은 확인 처리할 수 없습니다")
        }
        profile.acknowledgeLevel(level)
    }

    /** 요청에 있는 항목만 바꾼다 */
    @Transactional
    fun updateSettings(userId: Long, request: UpdatePlayerSettingsRequest): PlayerStatsResponse {
        val profile = lockProfile(userId)
        request.mascotName?.let { profile.rename(it) }
        request.effectsEnabled?.let { profile.changeEffects(it) }
        return toStats(profile, achievementService.load(userId), questService.load(userId))
    }

    /**
     * 프로필을 쓰기 전에 사용자 행을 잠근다.
     * 프로필 행은 없을 수 있어 잠글 수 없으므로, 항상 있는 사용자 행으로 같은 계정의 쓰기를 순서대로 처리한다.
     */
    private fun lockProfile(userId: Long): PlayerProfile {
        // 세션은 남아 있는데 사용자가 삭제된 경우
        userRepository.findByIdForUpdate(userId) ?: throw UnauthorizedException()
        return playerProfileRepository.findByIdOrNull(userId)
            ?: playerProfileRepository.save(PlayerProfile(userId))
    }

    private fun toStats(
        profile: PlayerProfile,
        state: AchievementService.State,
        quests: List<UserQuest>,
    ): PlayerStatsResponse {
        val record = state.record
        val progress = LevelPolicy.progressOf(record.totalExp)

        return PlayerStatsResponse(
            level = progress.level,
            totalExp = record.totalExp,
            expIntoLevel = progress.expIntoLevel,
            expToNextLevel = progress.expToNextLevel,
            currentStreak = record.streak.current,
            longestStreak = record.streak.longest,
            completedTicketCount = record.ticketCount,
            mascotName = profile.mascotName,
            effectsEnabled = profile.effectsEnabled,
            unseenLevelUp = if (progress.level > profile.seenLevel) {
                UnseenLevelUp(fromLevel = profile.seenLevel, toLevel = progress.level)
            } else {
                null
            },
            title = profile.titleCode?.let { TitleResponse.of(it) },
            equipment = EquipmentResponse(profile.headItem, profile.faceItem, profile.handItem),
            achievementEarned = state.earned.size,
            achievementTotal = Achievement.entries.size,
            unseenAchievements = state.earned
                .filter { it.seenAt == null }
                .map { UnseenAchievement(it.code.name, it.code.displayName) },
            unseenQuests = quests
                .filter { it.seenAt == null }
                .map { UnseenQuest(requireNotNull(it.id), it.code.displayName, it.code.rewardExp) },
        )
    }

    private fun totalExp(userId: Long): Int = expEventRepository.sumActiveExp(userId).toInt()

    private fun levelProgress(userId: Long) = LevelPolicy.progressOf(totalExp(userId))

    private fun today(): LocalDate = clock.instant().toServiceDate()

    private fun Instant.toServiceDate(): LocalDate = LocalDate.ofInstant(this, SERVICE_ZONE)
}
