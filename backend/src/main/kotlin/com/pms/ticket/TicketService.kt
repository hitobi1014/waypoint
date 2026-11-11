package com.pms.ticket

import com.pms.common.exception.EntityNotFoundException
import com.pms.common.exception.InvalidInputException
import com.pms.label.Label
import com.pms.label.LabelRepository
import com.pms.label.TicketLabel
import com.pms.label.TicketLabelRepository
import com.pms.label.dto.toLabelResponse
import com.pms.milestone.Milestone
import com.pms.milestone.MilestoneRepository
import com.pms.project.ProjectRepository
import com.pms.ticket.dto.*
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
) {

    @Transactional
    fun createTicket(request: CreateTicketRequest): TicketResponse {
        // 1. 프로젝트 존재하는지 검증
        validateProjectExists(request.projectId)

        // 2. 마일스톤 검증
        request.milestoneId?.let { milestoneId -> validateMilestone(milestoneId, request.projectId, request.dueDate) }

        // 3. 라벨 검증 (티켓 저장 전에 수행)
        // - distinct(): 같은 라벨 ID가 중복으로 오면 ticket_labels 복합 PK(ticket_id, label_id) 충돌로 500이 나므로 제거
        // - findAllById(): 라벨마다 findByIdOrNull을 호출하면 N번 조회되므로 IN 쿼리 1번으로 조회 (빈 목록이면 쿼리 없이 빈 리스트 반환)
        // - 조회 결과에 없는 ID가 있으면 저장 전에 404(LABEL_NOT_FOUND)로 처리
        val labelIds = request.labelIds.orEmpty().distinct()
        val labels = labelRepository.findAllById(labelIds)
        validateLabelIds(ids = labelIds, labels = labels)

        // 4. 티켓 저장
        val position = ticketRepository.findMaxPosition(request.projectId, request.status) + 1
        val savedTicket = ticketRepository.save(request.toEntity(position))

        // 5. 티켓-라벨 연결 저장 (라벨 검증을 통과한 ID만 저장됨)
        ticketLabelRepository.saveAll(labelIds.map { TicketLabel(ticketId = savedTicket.id!!, labelId = it) })

        return TicketResponse.from(savedTicket, labels.sortedBy { it.name }.map { it.toLabelResponse() })
    }

    fun getTickets(projectId: Long?): List<TicketListResponse> {
        // 1. 프로젝트 지정 시 프로젝트 존재 검증 후 해당 프로젝트 티켓 조회, 미지정 시 삭제되지 않은 모든 프로젝트의 티켓 조회
        val tickets = if (projectId != null) {
            projectRepository.findByIdOrNull(projectId) ?: throw EntityNotFoundException.project(projectId)
            ticketRepository.findByProjectIdOrderByStatusAscPositionAscIdAsc(projectId)
        } else {
            ticketRepository.findAllInActiveProjects()
        }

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

        // 6. 조립 (라벨은 getTicket과 동일하게 이름순)
        return tickets.map { ticket ->
            val labels = labelIdsByTicketId[ticket.id].orEmpty()
                .mapNotNull { labelById[it] }
                .sortedBy { it.name }
                .map { it.toLabelResponse() }

            TicketListResponse.from(
                ticket,
                labels,
                projectName = projectNameById[ticket.projectId]
                    ?: throw EntityNotFoundException.project(ticket.projectId),
                milestoneTitle = ticket.milestoneId?.let { milestoneTitleById[it] }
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
        return TicketResponse.from(ticket, labels.map { it.toLabelResponse() })
    }

    @Transactional
    fun updateTicket(ticketId: Long, request: UpdateTicketRequest): TicketResponse {
        // 1. 티켓 조회
        val ticket = ticketRepository.findByIdOrNull(ticketId) ?: throw EntityNotFoundException.ticket(ticketId)
        // 티켓의 프로젝트 이동은 지원하지 않으므로, 검증 기준은 요청이 아니라 티켓이 속한 projectId를 사용한다
        validateProjectExists(ticket.projectId)

        // 2. 마일스톤 검증
        request.milestoneId?.let { milestoneId -> validateMilestone(milestoneId, ticket.projectId, request.dueDate) }

        // 3. 라벨 검증 후 기존 라벨과의 차이만 반영 (검증은 DB 변경 전에 수행)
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
        ticketLabelRepository.deleteAll(savedTicketLabels.filter { it.labelId !in requestLabelIdSet })
        ticketLabelRepository.saveAll((requestLabelIds - savedLabelIds).map {
            TicketLabel(
                ticketId = ticketId,
                labelId = it
            )
        })

        // 4. 티켓 수정 (Dirty Checking으로 저장)
        ticket.updateInfo(title = request.title, description = request.description)
        if (request.status != ticket.status) {
            // 상태가 바뀌면 다른 칸반 컬럼으로 이동하므로 새 컬럼의 맨 끝에 배치
            ticket.changeStatus(request.status)
            val position = ticketRepository.findMaxPosition(ticket.projectId, request.status) + 1
            ticket.updatePosition(position)
        }
        ticket.changePriority(request.priority)
        ticket.assignToMilestone(request.milestoneId)
        ticket.updateEstimate(request.estimatedHours)
        ticket.updateDueDate(request.dueDate)
        ticket.updateExternalRef(request.externalRef) // TODO 추후 연결 -> 프론트에는 아직 입력 화면 없음

        // 5. 반환 (라벨은 getTicket과 동일하게 이름순)
        return TicketResponse.from(ticket, labels.sortedBy { it.name }.map { it.toLabelResponse() })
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
    fun updateTicketStatus(ticketId: Long, request: UpdateTicketStatusRequest) {
        // 1. 티켓 검증 & 프로젝트 검증
        val ticket = ticketRepository.findByIdOrNull(ticketId) ?: throw EntityNotFoundException.ticket(ticketId)
        validateProjectExists(ticket.projectId)

        // 2. 상태가 바뀌면 다른 칸반 컬럼으로 이동하므로 새 컬럼의 맨 끝에 배치 (Dirty Checking으로 저장)
        if (request.status != ticket.status) {
            val position = ticketRepository.findMaxPosition(ticket.projectId, request.status) + 1
            ticket.changeStatus(request.status)
            ticket.updatePosition(position)
        }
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