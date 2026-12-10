package com.pms.player

import com.pms.common.constant.SERVICE_ZONE
import com.pms.ticket.TicketPriority
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.ZonedDateTime

/**
 * 유효한 이력에서 계산한 기록. DB에 저장하지 않는다.
 *
 * 날짜·시각을 보는 항목(연속, 기한 내, 주말, 심야)은 소급분을 뺀다.
 */
data class PlayerRecord(
    val totalExp: Int,
    /** 서브태스크 제외, 소급 포함 */
    val ticketCount: Int,
    val milestoneCount: Int,
    val urgentCount: Int,
    val onTimeCount: Int,
    val weekendCount: Int,
    val nightCount: Int,
    val streak: StreakCalculator.Streak,
) {
    companion object {
        /** 심야는 서울 00:00~04:59 */
        private const val NIGHT_END_HOUR = 5

        private val COMPLETION_TYPES = setOf(ExpSourceType.TICKET, ExpSourceType.SUBTASK)

        fun from(activeEvents: List<ExpEvent>, today: LocalDate): PlayerRecord {
            // 티켓·서브태스크를 실제로 완료한 시각 (서울)
            val completions = activeEvents.filter { it.sourceType in COMPLETION_TYPES && !it.backfilled }
            val completedAt: List<ZonedDateTime> = completions.map { it.awardedAt.atZone(SERVICE_ZONE) }

            return PlayerRecord(
                totalExp = activeEvents.sumOf { it.amount },
                ticketCount = activeEvents.count { it.sourceType == ExpSourceType.TICKET },
                milestoneCount = activeEvents.count { it.sourceType == ExpSourceType.MILESTONE },
                urgentCount = activeEvents.count {
                    it.sourceType == ExpSourceType.TICKET && it.priority == TicketPriority.URGENT
                },
                onTimeCount = completions.count { it.onTime },
                weekendCount = completedAt.count {
                    it.dayOfWeek == DayOfWeek.SATURDAY || it.dayOfWeek == DayOfWeek.SUNDAY
                },
                nightCount = completedAt.count { it.hour < NIGHT_END_HOUR },
                streak = StreakCalculator.calculate(completedAt.map { it.toLocalDate() }.toSet(), today),
            )
        }
    }
}
