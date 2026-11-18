package com.pms.ticket.dto

import com.pms.ticket.Ticket
import com.pms.ticket.TicketPriority
import com.pms.ticket.TicketStatus
import java.time.LocalDate

/**
 * 부모 티켓 상세에 포함되는 서브태스크 요약
 */
data class SubtaskSummaryResponse(
    val id: Long,
    val title: String,
    val status: TicketStatus,
    val priority: TicketPriority,
    val dueDate: LocalDate?,
    val position: Int,
) {
    companion object {
        fun from(ticket: Ticket): SubtaskSummaryResponse {
            return SubtaskSummaryResponse(
                id = requireNotNull(ticket.id),
                title = ticket.title,
                status = ticket.status,
                priority = ticket.priority,
                dueDate = ticket.dueDate,
                position = ticket.position,
            )
        }
    }
}
