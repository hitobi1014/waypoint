package com.pms.player

import java.time.DayOfWeek
import java.time.LocalDate

/**
 * 연속 달성 일수 계산.
 * - 완료한 날은 주말이든 평일이든 1일을 더한다
 * - 완료가 없는 날은 지난 평일일 때만 끊는다 (주말과 아직 끝나지 않은 오늘은 건너뛴다)
 */
object StreakCalculator {

    data class Streak(val current: Int, val longest: Int)

    fun calculate(completedDates: Set<LocalDate>, today: LocalDate): Streak {
        var date = completedDates.minOrNull() ?: return Streak(0, 0)
        var current = 0
        var longest = 0
        while (!date.isAfter(today)) {
            if (date in completedDates) {
                current++
                longest = maxOf(longest, current)
            } else if (date != today && !date.isWeekend()) {
                current = 0
            }
            date = date.plusDays(1)
        }
        return Streak(current, longest)
    }

    private fun LocalDate.isWeekend() = dayOfWeek == DayOfWeek.SATURDAY || dayOfWeek == DayOfWeek.SUNDAY
}
