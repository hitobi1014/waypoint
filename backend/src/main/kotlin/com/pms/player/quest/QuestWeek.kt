package com.pms.player.quest

import com.pms.common.constant.SERVICE_ZONE
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.temporal.ChronoUnit

/**
 * 월요일 00:00 ~ 일요일 24:00 (서울)
 *
 * @property start 월요일
 */
data class QuestWeek(val start: LocalDate) {

    val end: LocalDate get() = start.plusDays(6)

    /** 이 주의 첫 순간 (포함) */
    val from: Instant get() = start.atStartOfDay(SERVICE_ZONE).toInstant()

    /** 다음 주의 첫 순간 (제외) */
    private val until: Instant get() = start.plusWeeks(1).atStartOfDay(SERVICE_ZONE).toInstant()

    operator fun contains(instant: Instant): Boolean = instant >= from && instant < until

    fun previous() = QuestWeek(start.minusWeeks(1))

    /** 고정 1개 + 순환 2개. 날짜로만 정해지므로 저장하지 않는다 */
    fun quests(): List<Quest> {
        val index = ChronoUnit.WEEKS.between(ROTATION_ANCHOR, start)
        val pool = Quest.ROTATION
        return listOf(
            Quest.FIXED,
            pool[Math.floorMod(2 * index, pool.size)],
            pool[Math.floorMod(2 * index + 1, pool.size)],
        )
    }

    companion object {
        /** 순환을 세기 시작하는 월요일 */
        private val ROTATION_ANCHOR = LocalDate.of(2026, 1, 5)

        fun of(date: LocalDate) = QuestWeek(date.with(DayOfWeek.MONDAY))

        fun of(instant: Instant) = of(LocalDate.ofInstant(instant, SERVICE_ZONE))
    }
}
