package com.pms.ticket

import com.pms.common.entity.SoftDeletableEntity
import jakarta.persistence.*
import org.hibernate.annotations.SQLDelete
import org.hibernate.annotations.SQLRestriction
import java.math.BigDecimal
import java.time.LocalDate

@Entity
@Table(name = "tickets")
@SQLDelete(sql = "UPDATE tickets SET deleted_at = NOW() WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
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
    var position: Int = 0
) : SoftDeletableEntity() {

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