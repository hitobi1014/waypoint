package com.pms.player

import com.pms.ticket.TicketPriority
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import java.time.Instant
import java.time.LocalDate

@DisplayName("EXP 지급액 규칙")
class ExpPolicyTest {

    private val dueDate = LocalDate.parse("2026-12-10")

    /** 서울 2026-12-10 12:00 */
    private val noon = Instant.parse("2026-12-10T03:00:00Z")

    @Test
    @DisplayName("우선순위별 기본 지급액 (마감일 없음)")
    fun `base exp by priority`() {
        val amounts = TicketPriority.entries.associateWith { ExpPolicy.ticketExp(false, it, null, noon) }

        assertEquals(
            mapOf(TicketPriority.LOW to 10, TicketPriority.MEDIUM to 20, TicketPriority.HIGH to 30, TicketPriority.URGENT to 50),
            amounts,
        )
    }

    @Test
    @DisplayName("기한 내 완료는 20% 추가")
    fun `on time bonus`() {
        val amounts = TicketPriority.entries.map { ExpPolicy.ticketExp(false, it, dueDate, noon) }

        assertEquals(listOf(12, 24, 36, 60), amounts)
    }

    @Test
    @DisplayName("서브태스크는 우선순위와 무관하게 5, 기한 내 6")
    fun `subtask exp`() {
        TicketPriority.entries.forEach {
            assertEquals(5, ExpPolicy.ticketExp(true, it, null, noon))
            assertEquals(6, ExpPolicy.ticketExp(true, it, dueDate, noon))
        }
    }

    @Test
    @DisplayName("마감 판단은 서울 자정 기준이다 (UTC 날짜가 아니다)")
    fun `due date boundary uses seoul midnight`() {
        // 서울 12/10 23:59:59 = UTC 12/10 14:59:59
        val lastSecond = Instant.parse("2026-12-10T14:59:59Z")
        // 서울 12/11 00:00:00 = UTC 12/10 15:00:00 (UTC 날짜는 아직 마감일이다)
        val nextDay = Instant.parse("2026-12-10T15:00:00Z")

        assertEquals(24, ExpPolicy.ticketExp(false, TicketPriority.MEDIUM, dueDate, lastSecond))
        assertEquals(20, ExpPolicy.ticketExp(false, TicketPriority.MEDIUM, dueDate, nextDay))
    }
}
