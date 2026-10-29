package com.pms.ticket

import com.pms.common.exception.EntityNotFoundException
import com.pms.common.exception.InvalidInputException
import com.pms.label.LabelRepository
import com.pms.label.TicketLabel
import com.pms.label.TicketLabelRepository
import com.pms.label.dto.toLabelResponse
import com.pms.milestone.MilestoneRepository
import com.pms.project.ProjectRepository
import com.pms.ticket.dto.CreateTicketRequest
import com.pms.ticket.dto.TicketListResponse
import com.pms.ticket.dto.TicketResponse
import com.pms.ticket.dto.toListResponse
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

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
        projectRepository.findByIdOrNull(request.projectId) ?: throw EntityNotFoundException.project(request.projectId)

        // 2. 마일스톤 검증
        if (request.milestoneId != null) {
            val milestone = milestoneRepository.findByIdOrNull(request.milestoneId)
                ?: throw EntityNotFoundException.milestone(request.milestoneId)

            if (milestone.projectId != request.projectId) {
                throw InvalidInputException("마일스톤 프로젝트ID(${milestone.projectId})와 티켓 프로젝트ID(${request.projectId})가 다릅니다.")
            }

            if (request.dueDate != null) {
                milestone.validateWithinPeriod(request.dueDate)
            }
        }

        // 3. 라벨 검증 (티켓 저장 전에 수행)
        // - distinct(): 같은 라벨 ID가 중복으로 오면 ticket_labels 복합 PK(ticket_id, label_id) 충돌로 500이 나므로 제거
        // - findAllById(): 라벨마다 findByIdOrNull을 호출하면 N번 조회되므로 IN 쿼리 1번으로 조회 (빈 목록이면 쿼리 없이 빈 리스트 반환)
        // - 조회 결과에 없는 ID가 있으면 저장 전에 404(LABEL_NOT_FOUND)로 처리
        val labelIds = request.labelIds.orEmpty().distinct()
        val labels = labelRepository.findAllById(labelIds)
        labelIds.firstOrNull { id -> labels.none { it.id == id } }
            ?.let { throw EntityNotFoundException.label(it) }

        // 4. 티켓 저장
        val position = ticketRepository.findMaxPosition(request.projectId, request.status) + 1
        val savedTicket = ticketRepository.save(request.toEntity(position))

        // 5. 티켓-라벨 연결 저장 (라벨 검증을 통과한 ID만 저장됨)
        ticketLabelRepository.saveAll(labelIds.map { TicketLabel(ticketId = savedTicket.id!!, labelId = it) })

        return TicketResponse.from(savedTicket, labels.map { it.toLabelResponse() })
    }

    fun getTickets(projectId: Long?): List<TicketListResponse> {
        // 1. 프로젝트 지정 시 프로젝트 존재 검증 후 해당 프로젝트 티켓 조회, 미지정 시 삭제되지 않은 모든 프로젝트의 티켓 조회
        val tickets = if (projectId != null) {
            projectRepository.findByIdOrNull(projectId) ?: throw EntityNotFoundException.project(projectId)
            ticketRepository.findByProjectIdOrderByStatusAscPositionAscIdAsc(projectId)
        } else {
            ticketRepository.findAllInActiveProjects()
        }

        return tickets.map { it.toListResponse() }
    }

    fun getTicket(ticketId: Long): TicketResponse {
        // 1. 티켓 조회
        val ticket = ticketRepository.findByIdOrNull(ticketId) ?: throw EntityNotFoundException.ticket(ticketId)
        projectRepository.findByIdOrNull(ticket.projectId) ?: throw EntityNotFoundException.project(ticket.projectId)

        // 2. 티켓-라벨 조회
        val labelIds = ticketLabelRepository.findByTicketId(ticketId)
            .map { tl -> tl.labelId }

        val labels = labelRepository.findAllById(labelIds).sortedBy { it.name }

        // 3. 반환
        return TicketResponse.from(ticket, labels.map { it.toLabelResponse() })
    }
}