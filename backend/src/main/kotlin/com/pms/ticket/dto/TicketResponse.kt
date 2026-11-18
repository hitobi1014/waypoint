package com.pms.ticket.dto

import com.pms.label.dto.LabelResponse
import com.pms.ticket.Ticket
import com.pms.ticket.TicketPriority
import com.pms.ticket.TicketStatus
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate

data class TicketResponse(
    val id: Long,
    val projectId: Long,
    val milestoneId: Long?,
    val title: String,
    val description: String?,
    val status: TicketStatus,
    val priority: TicketPriority,
    val dueDate: LocalDate?,
    val estimatedHours: BigDecimal?,
    val externalRef: String?,
    val position: Int,
    val labels: List<LabelResponse>,
    val createdAt: Instant,
    val updatedAt: Instant,
) {

    companion object {
        fun from(ticket: Ticket, labels: List<LabelResponse>): TicketResponse {
            return TicketResponse(
                id = requireNotNull(ticket.id),
                projectId = ticket.projectId,
                milestoneId = ticket.milestoneId,
                title = ticket.title,
                description = ticket.description,
                status = ticket.status,
                priority = ticket.priority,
                dueDate = ticket.dueDate,
                estimatedHours = ticket.estimatedHours,
                externalRef = ticket.externalRef,
                position = ticket.position,
                labels = labels,
                createdAt = ticket.createdAt,
                updatedAt = ticket.updatedAt,
            )
        }
    }
}
