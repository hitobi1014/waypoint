package com.pms.milestone

import com.pms.common.entity.SoftDeletableEntity
import com.pms.common.exception.InvalidInputException
import jakarta.persistence.*
import org.hibernate.annotations.SQLDelete
import org.hibernate.annotations.SQLRestriction
import java.time.LocalDate

@Entity
@Table(name = "milestones")
@SQLDelete(sql = "UPDATE milestones SET deleted_at = NOW() WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
class Milestone(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(name = "project_id", nullable = false)
    val projectId: Long,

    @Column(nullable = false)
    var title: String,

    @Column(columnDefinition = "TEXT")
    var description: String? = null,

    @Column(name = "start_date")
    var startDate: LocalDate? = null,

    @Column(name = "due_date")
    var dueDate: LocalDate? = null,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var status: MilestoneStatus = MilestoneStatus.PLANNED
) : SoftDeletableEntity() {

    /**
     * 주어진 날짜가 마일스톤 기간 안에 있는지 검증 (마일스톤 시작일/종료일이 없으면 해당 경계는 검증하지 않음)
     */
    fun validateWithinPeriod(date: LocalDate) {
        if ((startDate != null && date.isBefore(startDate)) || (dueDate != null && date.isAfter(dueDate))) {
            throw InvalidInputException("티켓 기간은 마일스톤 기간($startDate ~ $dueDate) 안에 있어야 합니다")
        }
    }

    fun updateInfo(title: String, description: String?) {
        this.title = title
        this.description = description
    }

    fun updateDates(startDate: LocalDate?, dueDate: LocalDate?) {
        if (startDate != null && dueDate != null && startDate.isAfter(dueDate)) {
            throw InvalidInputException("시작일은 종료일보다 이전이거나 같아야 합니다")
        }
        this.startDate = startDate
        this.dueDate = dueDate
    }

    fun changeStatus(newStatus: MilestoneStatus) {
        this.status = newStatus
    }
}