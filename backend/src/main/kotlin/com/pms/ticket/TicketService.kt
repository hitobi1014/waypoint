package com.pms.ticket

import com.pms.common.exception.BusinessException
import com.pms.common.exception.EntityNotFoundException
import com.pms.common.exception.ErrorCode
import com.pms.common.exception.InvalidInputException
import com.pms.label.Label
import com.pms.label.LabelRepository
import com.pms.label.TicketLabel
import com.pms.label.TicketLabelRepository
import com.pms.label.dto.LabelResponse
import com.pms.label.dto.toLabelResponse
import com.pms.milestone.Milestone
import com.pms.milestone.MilestoneRepository
import com.pms.player.ExpService
import com.pms.project.ProjectRepository
import com.pms.ticket.dto.*
import com.pms.ticket.dto.request.UpdateDueDateRequest
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate

@Service
@Transactional(readOnly = true)
class TicketService(
    private val ticketRepository: TicketRepository,
    private val projectRepository: ProjectRepository,
    private val milestoneRepository: MilestoneRepository,
    private val ticketLabelRepository: TicketLabelRepository,
    private val labelRepository: LabelRepository,
    private val expService: ExpService,
) {

    @Transactional
    fun createTicket(request: CreateTicketRequest, userId: Long): TicketResponse {
        // 1. 프로젝트 존재하는지 검증
        validateProjectExists(request.projectId)

        // 2. 부모 티켓 검증 (서브태스크로 생성하는 경우)
        val parent = request.parentTicketId?.let { findValidParent(it, request.projectId) }
        parent?.validateSubtaskDueDate(request.dueDate)

        // 3. 마일스톤 검증 (서브태스크도 요청 값을 그대로 사용. 부모 마일스톤 기본값 채우기는 프론트 몫이고,
        //    null이면 마일스톤 없이 저장한다)
        request.milestoneId?.let { validateMilestone(it, request.projectId, request.dueDate) }

        // 4. 라벨 검증 (티켓 저장 전에 수행)
        // - distinct(): 같은 라벨 ID가 중복으로 오면 ticket_labels 복합 PK(ticket_id, label_id) 충돌로 500이 나므로 제거
        // - findAllById(): 라벨마다 findByIdOrNull을 호출하면 N번 조회되므로 IN 쿼리 1번으로 조회 (빈 목록이면 쿼리 없이 빈 리스트 반환)
        // - 조회 결과에 없는 ID가 있으면 저장 전에 404(LABEL_NOT_FOUND)로 처리
        val labelIds = request.labelIds.orEmpty().distinct()
        val labels = labelRepository.findAllById(labelIds)
        validateLabelIds(ids = labelIds, labels = labels)

        // 5. 티켓 저장
        // - 일반 티켓: 같은 프로젝트/상태(칸반 컬럼)의 맨 끝, 서브태스크: 같은 부모의 서브태스크 맨 끝
        val position = if (parent == null) {
            ticketRepository.findMaxPosition(request.projectId, request.status) + 1
        } else {
            ticketRepository.findMaxSubtaskPosition(requireNotNull(parent.id)) + 1
        }
        val savedTicket = ticketRepository.save(request.toEntity(position))

        // 6. 티켓-라벨 연결 저장 (라벨 검증을 통과한 ID만 저장됨)
        ticketLabelRepository.saveAll(labelIds.map { TicketLabel(ticketId = savedTicket.id!!, labelId = it) })

        // 7. DONE으로 만들면 바로 지급
        if (savedTicket.status == TicketStatus.DONE) expService.syncTicket(savedTicket, userId)

        // 새로 만든 티켓은 서브태스크를 가질 수 없으므로 subtasks는 조회 없이 빈 목록
        return TicketResponse.from(
            savedTicket,
            labels.sortedBy { it.name }.map { it.toLabelResponse() },
            parentTicketTitle = parent?.title,
        )
    }

    fun getTickets(
        projectId: Long?,
        dueDateFrom: LocalDate?,
        dueDateTo: LocalDate?,
        includeSubtasks: Boolean,
    ): List<TicketListResponse> {
        // 1. 날짜 범위 검증: 기간은 쌍으로만 허용 (한쪽만 있으면 조회 범위가 열려 의미가 모호하므로 400)
        if ((dueDateFrom == null) != (dueDateTo == null)) {
            throw InvalidInputException("dueDateFrom과 dueDateTo는 함께 지정해야 합니다")
        }
        if (dueDateFrom != null && dueDateTo != null && dueDateFrom.isAfter(dueDateTo)) {
            throw InvalidInputException("시작일은 종료일보다 이후일 수 없습니다")
        }

        // 2. 프로젝트 지정 시 존재 검증 (미지정이면 쿼리에서 삭제되지 않은 프로젝트의 티켓으로 한정)
        if (projectId != null) {
            projectRepository.findByIdOrNull(projectId) ?: throw EntityNotFoundException.project(projectId)
        }

        // 3. 티켓 조회 (QueryDSL 동적 조건: 프로젝트/기간/서브태스크 포함 여부)
        val tickets = ticketRepository.findProjectsTickets(projectId, dueDateFrom, dueDateTo, includeSubtasks)

        if (tickets.isEmpty()) return emptyList()

        // 2. 티켓-라벨 일괄 조회 (티켓마다 조회하면 N+1이 되므로 IN 쿼리 1번 후 티켓별로 그룹핑)
        val labelIdsByTicketId = ticketLabelRepository.findByTicketIdIn(tickets.map { requireNotNull(it.id) })
            .groupBy({ it.ticketId }, { it.labelId })

        // 3. 라벨 일괄 조회 (id -> Label)
        val labelById = labelRepository.findAllById(labelIdsByTicketId.values.flatten().distinct())
            .associateBy { it.id }

        // 4. 프로젝트 일괄 조회
        val projectNameById =
            projectRepository.findAllById(tickets.map { it.projectId }.distinct())
                .associate { requireNotNull(it.id) to it.name }

        // 5. 마일스톤 일괄 조회 (id -> title). soft delete된 마일스톤은 조회되지 않아 title이 null이 된다
        val milestoneTitleById = milestoneRepository.findAllById(tickets.mapNotNull { it.milestoneId }.distinct())
            .associate { it.id to it.title }

        // 6. 서브태스크 개수 일괄 조회 (부모별 전체/DONE, 서브태스크가 없는 부모는 결과에 없음)
        val subtaskCountByParentId = ticketRepository.countSubtasksByParentIds(tickets.map { requireNotNull(it.id) })
            .associateBy { it.parentTicketId }

        // 7. 서브태스크의 부모 일괄 조회 (결과에 이미 있는 부모는 재사용, 없는 부모만 IN 쿼리 1번)
        //    부모는 기간 등 조회 조건과 무관하게 가져와야 하므로 ID로 조회한다
        val ticketById = tickets.associateBy { requireNotNull(it.id) }
        val missingParentIds = tickets.mapNotNull { it.parentTicketId }.distinct().filter { it !in ticketById }
        val parentById = ticketById + if (missingParentIds.isEmpty()) {
            emptyMap()
        } else {
            ticketRepository.findAllById(missingParentIds).associateBy { requireNotNull(it.id) }
        }

        // 8. 조립 (라벨은 getTicket과 동일하게 이름순)
        return tickets.map { ticket ->
            val labels = labelIdsByTicketId[ticket.id].orEmpty()
                .mapNotNull { labelById[it] }
                .sortedBy { it.name }
                .map { it.toLabelResponse() }

            val parent = ticket.parentTicketId?.let { parentById[it] }

            TicketListResponse.from(
                ticket,
                labels,
                projectName = projectNameById[ticket.projectId]
                    ?: throw EntityNotFoundException.project(ticket.projectId),
                milestoneTitle = ticket.milestoneId?.let { milestoneTitleById[it] },
                subtaskCount = subtaskCountByParentId[ticket.id]?.totalCount?.toInt() ?: 0,
                doneSubtaskCount = subtaskCountByParentId[ticket.id]?.doneCount?.toInt() ?: 0,
                parentTicketTitle = parent?.title,
                parentTicketDueDate = parent?.dueDate,
            )
        }
    }

    fun getTicket(ticketId: Long): TicketResponse {
        // 1. 티켓 조회
        val ticket = ticketRepository.findByIdOrNull(ticketId) ?: throw EntityNotFoundException.ticket(ticketId)
        validateProjectExists(ticket.projectId)

        // 2. 티켓-라벨 조회
        val labelIds = ticketLabelRepository.findByTicketId(ticketId)
            .map { tl -> tl.labelId }

        val labels = labelRepository.findAllById(labelIds).sortedBy { it.name }

        // 3. 반환
        return toTicketResponse(ticket, labels.map { it.toLabelResponse() })
    }

    @Transactional
    fun updateTicket(ticketId: Long, request: UpdateTicketRequest, userId: Long): TicketResponse {
        // 1. 티켓 조회 (상태가 바뀔 수 있으므로 잠금)
        val ticket = ticketRepository.findByIdForUpdate(ticketId) ?: throw EntityNotFoundException.ticket(ticketId)
        // 티켓의 프로젝트 이동은 지원하지 않으므로, 검증 기준은 요청이 아니라 티켓이 속한 projectId를 사용한다
        validateProjectExists(ticket.projectId)

        // 2. 서브태스크 부모 마감일 검증
        ticket.parentTicketId?.let { findParent(it) }?.validateSubtaskDueDate(request.dueDate)

        // 3. 마일스톤 검증
        request.milestoneId?.let { milestoneId -> validateMilestone(milestoneId, ticket.projectId, request.dueDate) }

        // 4. 라벨 검증 후 기존 라벨과의 차이만 반영 (검증은 DB 변경 전에 수행)
        // - 요청 라벨이 null이면 빈 목록으로 보고, 요청이 비어 있으면 "기존 - 요청"이 기존 전체가 되므로
        //   전체 삭제 케이스도 별도 분기 없이 같은 로직으로 처리된다
        // - 추가 = 요청 - 기존, 삭제 = 기존 - 요청. 같은 키를 동시에 추가/삭제하지 않으므로
        //   flush 순서(insert -> delete)로 인한 PK 충돌이 없다
        val requestLabelIds = request.labelIds.orEmpty().distinct()
        val labels = labelRepository.findAllById(requestLabelIds)
        validateLabelIds(ids = requestLabelIds, labels = labels)

        val savedTicketLabels = ticketLabelRepository.findByTicketId(ticketId)
        val savedLabelIds = savedTicketLabels.map { it.labelId }.toSet()
        val requestLabelIdSet = requestLabelIds.toSet()
        val labelsToDelete = savedTicketLabels.filter { it.labelId !in requestLabelIdSet }
        val labelIdsToAdd = requestLabelIds - savedLabelIds
        ticketLabelRepository.deleteAll(labelsToDelete)
        ticketLabelRepository.saveAll(labelIdsToAdd.map {
            TicketLabel(
                ticketId = ticketId,
                labelId = it
            )
        })
        // 라벨만 바뀌면 티켓 컬럼은 dirty가 아니라 updatedAt이 갱신되지 않으므로 명시적으로 갱신
        if (labelsToDelete.isNotEmpty() || labelIdsToAdd.isNotEmpty()) ticket.touch()

        // 5. 티켓 수정 (Dirty Checking으로 저장)
        ticket.updateInfo(title = request.title, description = request.description)
        val statusChanged = request.status != ticket.status
        if (statusChanged) {
            // 상태가 바뀌면 다른 칸반 컬럼으로 이동하므로 새 컬럼의 맨 끝에 배치
            // (서브태스크는 칸반 컬럼이 없으므로 position 유지)
            ticket.changeStatus(request.status)
            if (ticket.parentTicketId == null) {
                val position = ticketRepository.findMaxPosition(ticket.projectId, request.status) + 1
                ticket.updatePosition(position)
            }
        }
        ticket.changePriority(request.priority)
        ticket.assignToMilestone(request.milestoneId)
        ticket.updateEstimate(request.estimatedHours)
        ticket.updateDueDate(request.dueDate)
        clampSubtaskDueDates(ticket)
        ticket.updateExternalRef(request.externalRef) // TODO 추후 연결 -> 프론트에는 아직 입력 화면 없음
        // 지급액과 제목은 이번 요청의 값으로 정해야 하므로 모든 필드를 바꾼 뒤에 호출한다
        if (statusChanged) expService.syncTicket(ticket, userId)

        // 6. 반환 (라벨은 getTicket과 동일하게 이름순)
        // - flush: @LastModifiedDate는 flush 시점에 갱신되므로, 응답의 updatedAt이 수정 전 값이 되지 않게 먼저 반영한다
        ticketRepository.flush()
        return toTicketResponse(ticket, labels.sortedBy { it.name }.map { it.toLabelResponse() })
    }

    @Transactional
    fun deleteTicket(ticketId: Long) {
        // 1. 티켓 & 프로젝트 존재 검증
        val ticket = ticketRepository.findByIdOrNull(ticketId) ?: throw EntityNotFoundException.ticket(ticketId)
        validateProjectExists(ticket.projectId)

        // 2. 티켓 삭제 -> CASCADE로 ticket-label 엔티티 삭제
        ticketRepository.delete(ticket)
    }

    /**
     * 화면에서 낙관적 업데이트 하기에 따로 변환해서 반환 안함
     */
    @Transactional
    fun updateTicketStatus(ticketId: Long, request: UpdateTicketStatusRequest, userId: Long) {
        // 1. 티켓 검증 & 프로젝트 검증 (상태를 바꾸므로 잠금)
        val ticket = ticketRepository.findByIdForUpdate(ticketId) ?: throw EntityNotFoundException.ticket(ticketId)
        validateProjectExists(ticket.projectId)

        // 2. 상태가 바뀌면 다른 칸반 컬럼으로 이동하므로 새 컬럼의 맨 끝에 배치 (Dirty Checking으로 저장)
        //    서브태스크는 칸반 컬럼이 없으므로 position 유지
        if (request.status != ticket.status) {
            if (ticket.parentTicketId == null) {
                val position = ticketRepository.findMaxPosition(ticket.projectId, request.status) + 1
                ticket.changeStatus(request.status)
                ticket.updatePosition(position)
            } else {
                ticket.changeStatus(request.status)
            }
            expService.syncTicket(ticket, userId)
        }
    }

    @Transactional
    fun updateTicketDueDate(ticketId: Long, request: UpdateDueDateRequest) {
        // 1. 티켓 & 프로젝트 검증
        val ticket = ticketRepository.findByIdOrNull(ticketId) ?: throw EntityNotFoundException.ticket(ticketId)
        validateProjectExists(ticket.projectId)

        // 2. 서브태스크인 경우 부모 티켓 마감일 검증
        ticket.parentTicketId?.let { findParent(it) }?.validateSubtaskDueDate(request.dueDate)

        // 3. 마일스톤 기간 검증
        // - 삭제된 마일스톤은 티켓에 milestoneId가 남아 있어도 조회되지 않으므로, 404 대신 검증을 건너뛴다
        ticket.milestoneId?.let { milestoneRepository.findByIdOrNull(it) }?.let { milestone ->
            validateMilestoneBelongsToProject(milestone, ticket.projectId)
            validateDueDateWithinMilestone(request.dueDate, milestone)
        }

        // 4. 날짜 업데이트 (일반 티켓이면 서브태스크 마감일도 맞춘다)
        ticket.updateDueDate(request.dueDate)
        clampSubtaskDueDates(ticket)
    }

    /**
     * 상세/수정 응답 조립. 서브태스크 관련 필드(부모 제목, 자식 목록)는 여기서 한 번에 채운다.
     * - 서브태스크: 부모 제목 조회, subtasks는 빈 배열
     * - 일반 티켓: 자식 목록을 position 순으로 조회
     */
    private fun toTicketResponse(ticket: Ticket, labels: List<LabelResponse>): TicketResponse {
        val parentTitle = ticket.parentTicketId?.let { ticketRepository.findByIdOrNull(it)?.title }
        val subtasks = if (ticket.parentTicketId == null) {
            ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(requireNotNull(ticket.id))
                .map { SubtaskSummaryResponse.from(it) }
        } else {
            emptyList()
        }
        return TicketResponse.from(ticket, labels, parentTitle, subtasks)
    }

    /**
     * 일반 티켓의 마감일보다 늦은 서브태스크를 같은 마감일로 당긴다 (Dirty Checking으로 저장).
     * - 서브태스크는 자식이 없고, 마감일이 없으면 기준이 없으므로 조회하지 않는다
     * - 자동 조정되는 서브태스크의 마일스톤 기간은 검증하지 않는다
     */
    private fun clampSubtaskDueDates(ticket: Ticket) {
        val dueDate = ticket.dueDate ?: return
        if (ticket.parentTicketId != null) return
        ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(requireNotNull(ticket.id))
            .forEach { it.clampDueDateTo(dueDate) }
    }

    private fun findParent(parentId: Long): Ticket {
        return ticketRepository.findByIdOrNull(parentId) ?: throw EntityNotFoundException.ticket(parentId)
    }

    /**
     * 서브태스크의 부모로 쓸 수 있는 티켓인지 검증하고 반환한다.
     * - 부모가 없으면 404
     * - 부모가 이미 서브태스크이면 400 (깊이 1단계까지만 허용)
     * - 부모와 프로젝트가 다르면 400
     */
    private fun findValidParent(parentTicketId: Long, projectId: Long): Ticket {
        val parent = findParent(parentTicketId)
        if (parent.parentTicketId != null) {
            throw BusinessException(
                ErrorCode.SUBTASK_DEPTH_EXCEEDED,
                "티켓 ID: $parentTicketId 는 서브태스크이므로 하위 티켓을 만들 수 없습니다"
            )
        }
        if (parent.projectId != projectId) {
            throw InvalidInputException("부모 티켓 프로젝트ID(${parent.projectId})와 서브태스크 프로젝트ID(${projectId})가 다릅니다.")
        }
        return parent
    }

    private fun validateProjectExists(id: Long) {
        projectRepository.findByIdOrNull(id) ?: throw EntityNotFoundException.project(id)
    }

    private fun findMilestoneOrThrow(id: Long): Milestone {
        return milestoneRepository.findByIdOrNull(id) ?: throw EntityNotFoundException.milestone(id)
    }

    private fun validateMilestoneBelongsToProject(milestone: Milestone, projectId: Long) {
        if (milestone.projectId != projectId) {
            throw InvalidInputException("마일스톤 프로젝트ID(${milestone.projectId})와 티켓 프로젝트ID(${projectId})가 다릅니다.")
        }
    }

    private fun validateDueDateWithinMilestone(dueDate: LocalDate?, milestone: Milestone) {
        dueDate?.let { milestone.validateWithinPeriod(it) }
    }

    private fun validateMilestone(milestoneId: Long, projectId: Long, dueDate: LocalDate?) {
        val milestone = findMilestoneOrThrow(milestoneId)
        validateMilestoneBelongsToProject(milestone, projectId)
        validateDueDateWithinMilestone(dueDate, milestone)
    }

    private fun validateLabelIds(ids: List<Long>, labels: List<Label>) {
        ids.firstOrNull { id -> labels.none { it.id == id } }
            ?.let { throw EntityNotFoundException.label(it) }
    }
}