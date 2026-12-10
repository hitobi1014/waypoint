package com.pms.project

import com.pms.common.exception.EntityNotFoundException
import com.pms.document.DocumentRepository
import com.pms.milestone.MilestoneRepository
import com.pms.milestone.MilestoneStatus
import com.pms.project.dto.*
import com.pms.ticket.TicketRepository
import com.pms.ticket.TicketStatus
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit

@Service
@Transactional(readOnly = true)
class ProjectService(
    private val repository: ProjectRepository,
    private val milestoneRepository: MilestoneRepository,
    private val ticketRepository: TicketRepository,
    private val documentRepository: DocumentRepository,
) {

    companion object {
        // 남은 일수/지연 판단의 기준 시간대 (서버 JVM 시간대와 무관하게 고정)
        val ZONE: ZoneId = ZoneId.of("Asia/Seoul")
    }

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

    /**
     * 프로젝트 상세 조회
     *
     * 프로젝트 기본 정보, 통계, 마일스톤 목록, 티켓 요약 정보를 포함한 상세 정보 반환
     *
     * @param id 조회할 프로젝트 ID
     * @return 프로젝트 상세 정보
     * @throws EntityNotFoundException 프로젝트를 찾을 수 없는 경우
     *
     * 성능:
     * - 쿼리 수: 7개 (고정)
     * - N+1 문제 없음
     * - 마일스톤별 티켓 개수는 일괄 조회
     */
    fun getProjectById(id: Long): ProjectDetailResponse {
        // 1. 프로젝트 조회
        val project = repository.findByIdOrNull(id)
            ?: throw EntityNotFoundException(customMessage = "프로젝트를 찾을 수 없습니다. id=$id")

        // 2. 마일스톤 조회 (프로젝트에 속한 모든 마일스톤)
        val milestones = milestoneRepository.findByProjectId(id)

        // 3. 티켓 통계 조회
        // - GROUP BY 결과에는 티켓이 있는 상태만 있으므로, 모든 상태를 0으로 채워 응답에 항상 5개 키가 있게 한다
        val countByStatus = ticketRepository.countByProjectIdGroupByStatus(id)
            .associate { it.status to it.count.toInt() }
        val statusCounts = TicketStatus.entries.associateWith { countByStatus[it] ?: 0 }

        val totalTickets = statusCounts.values.sum()
        val doneTickets = statusCounts[TicketStatus.DONE] ?: 0
        val progress = if (totalTickets > 0) (doneTickets * 100) / totalTickets else 0

        // 4. 마일스톤별 티켓 개수 조회
        val milestoneTicketCounts = ticketRepository.countTicketsByMilestones(id)
            .associate { it.milestoneId to (it.totalCount.toInt() to it.doneCount.toInt()) }

        // 5. 최근 티켓 5개 조회 (DONE 제외, 수정일 기준)
        val recentTickets = ticketRepository.findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc(id, TicketStatus.DONE)

        // 6. DONE 제외한 티켓 총 개수 (더보기 표시용)
        val totalNonDoneTickets = ticketRepository
            .countByProjectIdAndStatusNot(id, TicketStatus.DONE)
            .toInt()

        // 7. 남은 일수 계산 (기준일: 서울 시간대의 오늘. 마감 당일 0, 지나면 음수)
        val today = LocalDate.now(ZONE)
        val daysUntilDue = project.dueDate?.let { ChronoUnit.DAYS.between(today, it).toInt() }

        // 8. DTO 변환
        return ProjectDetailResponse(
            id = project.id!!,
            name = project.name,
            description = project.description,
            status = project.status,
            startDate = project.startDate,
            dueDate = project.dueDate,
            repoUrl = project.repoUrl,
            repoOwner = project.repoOwner,
            repoName = project.repoName,
            createdAt = project.createdAt,
            updatedAt = project.updatedAt,
            statistics = ProjectStatistics(
                progress = progress,
                totalTickets = totalTickets,
                doneTickets = doneTickets,
                totalMilestones = milestones.size,
                totalDocuments = documentRepository.countByProjectId(id).toInt(),
                daysUntilDue = daysUntilDue
            ),
            milestones = milestones.map { milestone ->
                val (total, done) = milestoneTicketCounts[milestone.id] ?: (0 to 0)
                MilestoneInDetail(
                    id = requireNotNull(milestone.id) {
                        "마일스톤 존재 확인이 필요합니다"
                    },
                    title = milestone.title,
                    status = milestone.status,
                    startDate = milestone.startDate,
                    dueDate = milestone.dueDate,
                    // 완료(DONE)된 마일스톤은 마감일이 지나도 지연으로 보지 않는다
                    isOverdue = milestone.status != MilestoneStatus.DONE &&
                        (milestone.dueDate?.isBefore(today) ?: false),
                    totalTickets = total,
                    doneTickets = done
                )
            }.sortedWith(
                // 정렬: IN_PROGRESS (마감일순) > PLANNED (마감일순) > DONE
                compareBy<MilestoneInDetail> {
                    when (it.status) {
                        MilestoneStatus.IN_PROGRESS -> 0
                        MilestoneStatus.PLANNED -> 2
                        MilestoneStatus.DONE -> 3
                    }
                }.thenBy { it.dueDate ?: LocalDate.MAX }  // null은 마지막
            ),
            ticketSummary = TicketSummary(
                statusCounts = statusCounts,      // 모든 상태 포함
                totalNonDoneTickets = totalNonDoneTickets
            ),
            recentTickets = recentTickets.map { ticket ->
                TicketInDetail(
                    id = ticket.id!!,
                    title = ticket.title,
                    status = ticket.status
                )
            }
        )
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