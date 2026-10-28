package com.pms.ticket.dto

import com.pms.ticket.Ticket
import com.pms.ticket.TicketPriority
import com.pms.ticket.TicketStatus
import java.time.LocalDate

data class TicketListResponse(
    val id: Long,
    val projectId: Long,
    val milestoneId: Long?,
    val title: String,
    val status: TicketStatus,
    val priority: TicketPriority,
    val dueDate: LocalDate?,
    val position: Int,
)

fun Ticket.toListResponse(): TicketListResponse {
    return TicketListResponse(
        id = requireNotNull(id),
        projectId = projectId,
        milestoneId = milestoneId,
        title = title,
        status = status,
        priority = priority,
        dueDate = dueDate,
        position = position,
    )
}