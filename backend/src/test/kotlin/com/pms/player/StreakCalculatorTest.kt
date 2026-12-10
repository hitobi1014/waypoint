package com.pms.player

import com.pms.player.StreakCalculator.Streak
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import java.time.LocalDate

/** 2026-12-07은 월요일, 12-12/13은 주말이다 */
@DisplayName("연속 달성 계산")
class StreakCalculatorTest {

    private fun day(day: Int) = LocalDate.of(2026, 12, day)

    private fun streak(today: Int, vararg completed: Int) =
        StreakCalculator.calculate(completed.map { day(it) }.toSet(), day(today))

    @Test
    @DisplayName("완료가 없으면 0")
    fun `empty`() {
        assertEquals(Streak(0, 0), streak(today = 10))
    }

    @Test
    @DisplayName("주말에 완료가 없어도 이어진다")
    fun `weekend gap`() {
        assertEquals(Streak(3, 3), streak(today = 14, 10, 11, 14))
    }

    @Test
    @DisplayName("주말에 완료하면 일수가 올라간다")
    fun `weekend completion counts`() {
        assertEquals(Streak(3, 3), streak(today = 14, 11, 12, 14))
    }

    @Test
    @DisplayName("평일 하루가 비면 끊기고, 최장 기록은 남는다")
    fun `weekday gap breaks`() {
        assertEquals(Streak(1, 2), streak(today = 10, 7, 8, 10))
    }

    @Test
    @DisplayName("오늘 아직 완료가 없어도 어제까지의 기록이 유지된다")
    fun `today not yet completed`() {
        assertEquals(Streak(2, 2), streak(today = 10, 8, 9))
    }

    @Test
    @DisplayName("어제(평일)가 비었으면 현재 기록은 0")
    fun `yesterday missed`() {
        assertEquals(Streak(0, 2), streak(today = 10, 7, 8))
    }
}
