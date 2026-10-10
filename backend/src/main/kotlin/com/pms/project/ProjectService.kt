package com.pms.project

import com.pms.common.exception.EntityNotFoundException
import com.pms.milestone.MilestoneRepository
import com.pms.project.dto.*
import com.pms.ticket.TicketPriority
import com.pms.ticket.TicketRepository
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class ProjectService(
    private val repository: ProjectRepository,
    private val milestoneRepository: MilestoneRepository,
    private val ticketRepository: TicketRepository,
) {

    @Transactional
    fun createProject(request: CreateProjectRequest): ProjectResponse {
        val savedProject = request.toEntity().let { repository.save(it) }
        return savedProject.toCreateResponse()
    }

    /**
     * 프로젝트 목록 조회 (생성일 최신순)
     *
     * 성능 최적화:
     * - Batch 조회로 N+1 문제 방지
     * - 쿼리 수: 1 (projects) + 1 (milestones) + 2 (tickets) = 4개 (고정)
     */
    fun getAllProjects(): List<ProjectListResponse> {
        // 1. 프로젝트 목록 조회
        val projects = repository.findAllByOrderByCreatedAtDesc()
        if (projects.isEmpty()) return emptyList()

        // 2. 프로젝트 ID 추출
        val projectIds = projects.mapNotNull { it.id }

        // 3. Milestone 개수 일괄 조회 (1개 쿼리)
        val milestoneCounts = milestoneRepository.countByProjectIdIn(projectIds)
            .associate { it.projectId to it.count.toInt() }

        // 4. Ticket 개수 일괄 조회 (1개 쿼리)
        val ticketCounts = ticketRepository.countByProjectIdIn(projectIds)
            .associate { it.projectId to it.count.toInt() }

        // 5. 진행률 일괄 조회 (1개 쿼리)
        val progressMap = ticketRepository.calculateProgressByProjectIds(projectIds)
            .associate { it.projectId to it.progress }

        // 6. DTO 변환
        return projects.map { project ->
            ProjectListResponse.from(
                project = project,
                milestoneCount = milestoneCounts[project.id] ?: 0,
                ticketCount = ticketCounts[project.id] ?: 0,
                progress = progressMap[project.id] ?: 0
            )
        }
    }

    fun getProjectById(id: Long): ProjectResponse {
        val project = repository.findByIdOrNull(id)
            ?: throw EntityNotFoundException(customMessage = "프로젝트를 찾을 수 없습니다. id=$id")

        return project.toResponse()
    }

    /**
     * 프로젝트 업데이트 (PATCH)
     *
     * 폼 전체 상태 업데이트 방식:
     * - 프론트엔드는 수정 폼의 모든 현재 값을 전송
     * - 백엔드는 받은 값으로 모든 필드 업데이트
     * - JPA 변경 감지(Dirty Checking)로 실제 변경된 컬럼만 UPDATE
     * - repository.save() 호출 불필요 (트랜잭션 커밋 시 자동 반영)
     */
    @Transactional
    fun updateProject(id: Long, request: UpdateProjectRequest): ProjectResponse {
        val project = repository.findByIdOrNull(id)
            ?: throw EntityNotFoundException(customMessage = "프로젝트를 찾을 수 없습니다. id=$id")

        // 도메인 메서드로 상태 변경
        project.updateInfo(request.name, request.description)
        project.updateDates(request.startDate, request.dueDate)
        project.changeStatus(request.status)
        project.updateRepository(request.repoUrl, request.repoOwner, request.repoName)

        return project.toResponse()
    }

    @Transactional
    fun deleteProject(id: Long) {
        val project = repository.findByIdOrNull(id)
            ?: throw EntityNotFoundException(customMessage = "프로젝트를 찾을 수 없습니다. id=$id")
        repository.delete(project)
    }
}