package com.pms.milestone

import com.pms.common.exception.EntityNotFoundException
import com.pms.document.DocumentRepository
import com.pms.milestone.dto.CreateMilestoneRequest
import com.pms.milestone.dto.MilestoneResponse
import com.pms.milestone.dto.UpdateMilestoneRequest
import com.pms.milestone.dto.toResponse
import com.pms.player.ExpService
import com.pms.project.ProjectRepository
import com.pms.ticket.TicketRepository
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class MilestoneService(
    private val milestoneRepository: MilestoneRepository,
    private val projectRepository: ProjectRepository,
    private val ticketRepository: TicketRepository,
    private val documentRepository: DocumentRepository,
    private val expService: ExpService,
) {

    /**
     * 프로젝트의 마일스톤 목록 조회
     *
     * 쿼리 수: 마일스톤 1 + 티켓 집계 1 = 2개 (마일스톤 수와 무관, N+1 없음)
     * 티켓이 없는 마일스톤은 집계 결과에 없으므로 0으로 채운다.
     * 삭제된 마일스톤은 @SQLRestriction으로 목록에 없으므로, 집계에 남은 milestoneId는 무시된다.
     */
    fun getMilestones(projectId: Long): List<MilestoneResponse> {
        // 1. 마일스톤 목록 조회
        val milestones = milestoneRepository.findByProjectId(projectId)
        if (milestones.isEmpty()) return emptyList()

        // 2. 마일스톤별 티켓 개수 일괄 조회 후 DTO 변환
        val counts = ticketRepository.countTicketsByMilestones(projectId).associateBy { it.milestoneId }
        return milestones.map {
            val count = counts[it.id]
            it.toResponse(
                totalTickets = count?.totalCount?.toInt() ?: 0,
                doneTickets = count?.doneCount?.toInt() ?: 0,
            )
        }
    }

    @Transactional
    fun createMilestone(request: CreateMilestoneRequest): MilestoneResponse {
        // 1. 프로젝트 조회 및 기간 검증
        val project = projectRepository.findByIdOrNull(request.projectId)
            ?: throw EntityNotFoundException.project(request.projectId)
        project.validateWithinPeriod(request.startDate, request.dueDate)

        // 2. 마일스톤 저장
        // - 방금 만든 마일스톤에는 티켓이 있을 수 없으므로 집계 없이 0으로 응답한다
        val savedMilestone = milestoneRepository.save(request.toEntity())
        return savedMilestone.toResponse(totalTickets = 0, doneTickets = 0)
    }

    @Transactional
    fun updateMilestone(id: Long, request: UpdateMilestoneRequest, userId: Long): MilestoneResponse {
        // 상태가 바뀔 수 있으므로 잠금
        val milestone = milestoneRepository.findByIdForUpdate(id)
            ?: throw EntityNotFoundException.milestone(id)
        val project = projectRepository.findByIdOrNull(milestone.projectId)
            ?: throw EntityNotFoundException.project(milestone.projectId)
        project.validateWithinPeriod(request.startDate, request.dueDate)

        // 도메인 메서드로 상태 변경 (Dirty Checking으로 저장)
        milestone.updateInfo(request.title, request.description)
        milestone.updateDates(request.startDate, request.dueDate)
        if (request.status != milestone.status) {
            milestone.changeStatus(request.status)
            // 이력의 제목은 위에서 바꾼 새 제목이어야 하므로 updateInfo 뒤에 호출한다
            expService.syncMilestone(milestone, userId)
        }

        // 티켓 개수는 수정 대상이 아니지만 응답에는 현재 값이 필요하므로 집계한다
        val count = ticketRepository.countTicketsByMilestones(milestone.projectId)
            .firstOrNull { it.milestoneId == id }
        return milestone.toResponse(
            totalTickets = count?.totalCount?.toInt() ?: 0,
            doneTickets = count?.doneCount?.toInt() ?: 0,
        )
    }

    @Transactional
    fun deleteMilestone(id: Long) {
        val milestone = milestoneRepository.findByIdOrNull(id) ?: throw EntityNotFoundException.milestone(id)
        milestoneRepository.delete(milestone)
        // soft delete라 FK의 ON DELETE SET NULL이 동작하지 않으므로 문서 연결은 직접 끊는다
        documentRepository.detachMilestone(id)
    }
    
}