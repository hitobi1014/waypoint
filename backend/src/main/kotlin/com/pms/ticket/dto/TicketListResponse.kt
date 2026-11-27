package com.pms.ticket.dto

import com.pms.label.dto.LabelResponse
import com.pms.ticket.Ticket
import com.pms.ticket.TicketPriority
import com.pms.ticket.TicketStatus
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate

data class TicketListResponse(
    val id: Long,
    val projectId: Long,
    val projectName: String,
    val milestoneId: Long?,
    val title: String,
    val status: TicketStatus,
    val priority: TicketPriority,
    val dueDate: LocalDate?,
    val position: Int,

    // 추가목록
    val estimatedHours: BigDecimal?,
    val updatedAt: Instant,
    val labels: List<LabelResponse>,
    val milestoneTitle: String?,
    val subtaskCount: Int,
    val doneSubtaskCount: Int,

    // 서브태스크가 목록에 포함될 때(includeSubtasks=true) 채워진다. 일반 티켓은 null
    val parentTicketId: Long?,
    val parentTicketTitle: String?,
    // 부모의 마감일. 일반 티켓이거나 부모에 마감일이 없으면 null (프론트의 드롭 가능 날짜 판단용)
    val parentTicketDueDate: LocalDate?,
) {
    companion object {
        fun from(
            ticket: Ticket,
            labels: List<LabelResponse>,
            projectName: String,
            milestoneTitle: String?,
            subtaskCount: Int = 0,
            doneSubtaskCount: Int = 0,
            parentTicketTitle: String? = null,
            parentTicketDueDate: LocalDate? = null,
        ): TicketListResponse {
            return TicketListResponse(
                id = requireNotNull(ticket.id),
                projectId = ticket.projectId,
                projectName = projectName,
                milestoneId = ticket.milestoneId,
                title = ticket.title,
                status = ticket.status,
                priority = ticket.priority,
                dueDate = ticket.dueDate,
                position = ticket.position,
                estimatedHours = ticket.estimatedHours,
                updatedAt = ticket.updatedAt,
                labels = labels,
                milestoneTitle = milestoneTitle,
                subtaskCount = subtaskCount,
                doneSubtaskCount = doneSubtaskCount,
                parentTicketId = ticket.parentTicketId,
                parentTicketTitle = parentTicketTitle,
                parentTicketDueDate = parentTicketDueDate,
            )

        }
    }
}