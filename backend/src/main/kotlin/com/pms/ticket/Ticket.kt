package com.pms.ticket

import com.pms.common.entity.BaseEntity
import jakarta.persistence.*
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate

@Entity
@Table(name = "tickets")
class Ticket(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(name = "project_id", nullable = false)
    val projectId: Long,

    @Column(name = "milestone_id")
    var milestoneId: Long? = null,

    @Column(nullable = false)
    var title: String,

    @Column(columnDefinition = "TEXT")
    var description: String? = null,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var status: TicketStatus = TicketStatus.BACKLOG,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var priority: TicketPriority = TicketPriority.MEDIUM,

    @Column(name = "due_date")
    var dueDate: LocalDate? = null,

    @Column(name = "estimated_hours", precision = 10, scale = 2)
    var estimatedHours: BigDecimal? = null,

    // GitHub Issue/PR 번호 매핑
    @Column(name = "external_ref")
    var externalRef: String? = null,

    // 티켓 순서 order
    @Column(nullable = false)
    var position: Int = 0,

    // 부모 티켓 ID (서브태스크일 때만 값 존재, 1 depth). val + updatable=false: 생성 후 변경 불가
    @Column(name = "parent_ticket_id", updatable = false)
    val parentTicketId: Long? = null
) : BaseEntity() {

    /**
     * 티켓 컬럼은 그대로지만 연관 데이터(예: 라벨)가 바뀐 경우 updatedAt을 명시적으로 갱신한다.
     * (@LastModifiedDate는 엔티티가 dirty일 때만 동작하므로)
     */
    fun touch() {
        this.updatedAt = Instant.now()
    }


    fun updateInfo(title: String, description: String?) {
        this.title = title
        this.description = description
    }

    fun changeStatus(newStatus: TicketStatus) {
        this.status = newStatus
    }

    fun changePriority(newPriority: TicketPriority) {
        this.priority = newPriority
    }

    fun assignToMilestone(milestoneId: Long?) {
        this.milestoneId = milestoneId
    }

    fun updateEstimate(estimatedHours: BigDecimal?) {
        this.estimatedHours = estimatedHours
    }

    fun updateDueDate(dueDate: LocalDate?) {
        this.dueDate = dueDate
    }

    fun updateExternalRef(externalRef: String?) {
        this.externalRef = externalRef
    }

    fun updatePosition(position: Int) {
        this.position = position
    }
}