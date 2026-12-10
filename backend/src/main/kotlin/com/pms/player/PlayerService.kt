package com.pms.player

import com.pms.auth.repository.UserRepository
import com.pms.common.constant.SERVICE_ZONE
import com.pms.common.exception.InvalidInputException
import com.pms.common.exception.UnauthorizedException
import com.pms.player.dto.ActivityDayResponse
import com.pms.player.dto.ExpEventResponse
import com.pms.player.dto.PlayerStatsResponse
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
    private val clock: Clock,
) {

    /** 프로필 행이 없으면 기본값으로 응답한다. 조회에서는 저장하지 않는다 */
    fun getStats(userId: Long): PlayerStatsResponse =
        toStats(userId, playerProfileRepository.findByIdOrNull(userId) ?: PlayerProfile(userId))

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
        return toStats(userId, profile)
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

    private fun toStats(userId: Long, profile: PlayerProfile): PlayerStatsResponse {
        val totalExp = totalExp(userId)
        val progress = LevelPolicy.progressOf(totalExp)
        val completedDates = expEventRepository.findCompletionTimes(userId, Instant.EPOCH)
            .map { it.toServiceDate() }
            .toSet()
        val streak = StreakCalculator.calculate(completedDates, today())

        return PlayerStatsResponse(
            level = progress.level,
            totalExp = totalExp,
            expIntoLevel = progress.expIntoLevel,
            expToNextLevel = progress.expToNextLevel,
            currentStreak = streak.current,
            longestStreak = streak.longest,
            completedTicketCount = expEventRepository
                .countByUserIdAndSourceTypeAndRevokedAtIsNull(userId, ExpSourceType.TICKET)
                .toInt(),
            mascotName = profile.mascotName,
            effectsEnabled = profile.effectsEnabled,
            unseenLevelUp = if (progress.level > profile.seenLevel) {
                UnseenLevelUp(fromLevel = profile.seenLevel, toLevel = progress.level)
            } else {
                null
            },
        )
    }

    private fun totalExp(userId: Long): Int = expEventRepository.sumActiveExp(userId).toInt()

    private fun levelProgress(userId: Long) = LevelPolicy.progressOf(totalExp(userId))

    private fun today(): LocalDate = clock.instant().toServiceDate()

    private fun Instant.toServiceDate(): LocalDate = LocalDate.ofInstant(this, SERVICE_ZONE)
}
