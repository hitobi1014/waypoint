package com.pms.player

import com.pms.player.quest.Quest
import com.pms.player.quest.QuestWeek
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import java.time.Instant
import java.time.LocalDate

@DisplayName("퀘스트 주 계산과 순환")
class QuestWeekTest {

    private fun week(date: String) = QuestWeek.of(LocalDate.parse(date))

    @Test
    @DisplayName("주는 서울 월요일 00:00부터 일요일 24:00까지다")
    fun `seoul week boundary`() {
        val week = week("2026-12-10")
        val sundayLast = Instant.parse("2026-12-13T14:59:59Z") // 서울 12/13(일) 23:59:59
        val mondayFirst = Instant.parse("2026-12-13T15:00:00Z") // 서울 12/14(월) 00:00

        assertEquals(LocalDate.parse("2026-12-07"), week.start)
        assertEquals(LocalDate.parse("2026-12-13"), week.end)
        assertTrue(Instant.parse("2026-12-06T15:00:00Z") in week)
        assertFalse(Instant.parse("2026-12-06T14:59:59Z") in week)
        assertTrue(sundayLast in week)
        assertFalse(mondayFirst in week)
        assertEquals(LocalDate.parse("2026-12-14"), QuestWeek.of(mondayFirst).start)
    }

    @Test
    @DisplayName("연말을 넘는 주도 한 주다")
    fun `week over new year`() {
        val week = week("2027-01-01")

        assertEquals(LocalDate.parse("2026-12-28"), week.start)
        assertEquals(LocalDate.parse("2027-01-03"), week.end)
        assertEquals(week, week("2026-12-28"))
        assertEquals(week.quests(), week("2027-01-03").quests())
    }

    @Test
    @DisplayName("고정 1개와 순환 2개이고, 5주 동안 순환 풀의 각 항목이 두 번씩 나온다")
    fun `rotation`() {
        val weeks = (0L until 5).map { week("2026-12-07").let { w -> QuestWeek(w.start.plusWeeks(it)) } }

        weeks.forEach {
            assertEquals(Quest.TICKET_5, it.quests().first())
            assertEquals(3, it.quests().toSet().size)
        }
        assertEquals(
            Quest.ROTATION.associateWith { 2 },
            weeks.flatMap { it.quests().drop(1) }.groupingBy { it }.eachCount(),
        )
    }

    @Test
    @DisplayName("기준 주(2026-01-05)부터 센 순서대로 고른다")
    fun `rotation index`() {
        assertEquals(listOf(Quest.TICKET_5, Quest.ACTIVE_3_DAYS, Quest.HIGH_2), week("2026-01-05").quests())
        assertEquals(listOf(Quest.TICKET_5, Quest.ON_TIME_3, Quest.SUBTASK_5), week("2026-01-12").quests())
        assertEquals(listOf(Quest.TICKET_5, Quest.HIGH_2, Quest.ON_TIME_3), week("2026-12-07").quests())
        // 기준 주 이전도 음수 인덱스 없이 이어진다
        assertEquals(listOf(Quest.TICKET_5, Quest.SUBTASK_5, Quest.DOCUMENT_1), week("2025-12-29").quests())
    }
}
