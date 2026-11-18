package com.pms.ticket.dto

import com.pms.ticket.Ticket
import com.pms.ticket.TicketPriority
import com.pms.ticket.TicketStatus
import jakarta.validation.constraints.Digits
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.PositiveOrZero
import jakarta.validation.constraints.Size
import java.math.BigDecimal
import java.time.LocalDate

data class CreateTicketRequest(
    @field:Positive(message = "프로젝트ID는 1 이상이어야 합니다.")
    val projectId: Long,

    @field:Positive(message = "마일스톤ID는 1 이상이어야 합니다.")
    val milestoneId: Long?,

    @field:NotBlank(message = "티켓 제목은 필수입니다")
    @field:Size(max = 100, message = "티켓 제목은 100자를 초과할 수 없습니다.")
    val title: String,

    @field:Size(max = 2000, message = "설명은 2000자를 초과할 수 없습니다.")
    val description: String?,

    val status: TicketStatus,
    val priority: TicketPriority,

    val dueDate: LocalDate?,

    @field:PositiveOrZero(message = "예상 시간은 0 이상이어야 합니다.")
    @field:Digits(integer = 8, fraction = 2)
    val estimatedHours: BigDecimal?,

    @field:Size(max = 255, message = "최대 길이는 255자입니다")
    val externalRef: String?,

    val labelIds: List<Long>?,

    // 지정하면 해당 티켓의 서브태스크로 생성 (생성 후 변경 불가)
    @field:Positive(message = "부모 티켓ID는 1 이상이어야 합니다.")
    val parentTicketId: Long? = null,
) {
    /**
     * @param milestoneId 서브태스크는 요청에 마일스톤이 없으면 부모 값을 기본값으로 쓰므로 Service에서 결정해 넘긴다
     */
    fun toEntity(position: Int, milestoneId: Long? = this.milestoneId): Ticket {
        return Ticket(
            projectId = projectId,
            milestoneId = milestoneId,
            parentTicketId = parentTicketId,
            title = title,
            description = description,
            status = status,
            priority = priority,
            dueDate = dueDate,
            position = position,
            estimatedHours = estimatedHours,
            externalRef = externalRef,
        )
    }
}
