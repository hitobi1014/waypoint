package com.pms.ticket

import com.pms.common.entity.BaseEntity
import com.pms.common.exception.BusinessException
import com.pms.common.exception.ErrorCode
import jakarta.persistence.*
import org.hibernate.annotations.DynamicUpdate
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate

@Entity
@Table(name = "tickets")
// 바뀐 컬럼만 UPDATE한다. 전체 컬럼을 쓰면 마감일만 바꾼 요청이 그 사이 커밋된 상태를 옛 값으로 덮어쓴다
@DynamicUpdate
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
     * 서브태스크 마감일이 이 티켓(부모)의 마감일보다 늦지 않은지 검증
     * - 부모 또는 서브태스크의 마감일이 없으면 비교할 수 없으므로 통과
     * - 같은 날은 허용
     * @param subtaskDueDate 서브태스크에 새로 지정하려는 마감일
     */
    fun validateSubtaskDueDate(subtaskDueDate: LocalDate?) {
        val parentDueDate = this.dueDate ?: return
        if (subtaskDueDate != null && subtaskDueDate.isAfter(parentDueDate)) {
            throw BusinessException(
                ErrorCode.SUBTASK_DUE_DATE_AFTER_PARENT,
                "서브태스크의 마감일은 부모 티켓의 마감일($parentDueDate)보다 늦을 수 없습니다"
            )
        }
    }

    /**
     * 부모 마감일이 앞당겨진 경우, 이 서브태스크의 마감일이 더 늦으면 부모 마감일로 맞춘다.
     * 마감일이 없거나 부모 마감일 이내면 변경하지 않는다.
     */
    fun clampDueDateTo(parentDueDate: LocalDate) {
        if (dueDate?.isAfter(parentDueDate) == true) {
            this.dueDate = parentDueDate
        }
    }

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