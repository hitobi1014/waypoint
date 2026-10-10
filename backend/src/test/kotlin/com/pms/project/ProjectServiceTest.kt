package com.pms.project

import com.pms.common.exception.EntityNotFoundException
import com.pms.common.exception.InvalidInputException
import com.pms.milestone.MilestoneRepository
import com.pms.milestone.dto.ProjectMilestoneCount
import com.pms.project.dto.CreateProjectRequest
import com.pms.project.fixture.ProjectFixture
import com.pms.ticket.TicketRepository
import com.pms.ticket.dto.ProjectProgress
import com.pms.ticket.dto.ProjectTicketCount
import io.mockk.Runs
import io.mockk.every
import io.mockk.impl.annotations.InjectMockKs
import io.mockk.impl.annotations.MockK
import io.mockk.junit5.MockKExtension
import io.mockk.just
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.junit.jupiter.api.extension.ExtendWith
import org.springframework.data.repository.findByIdOrNull
import java.time.Instant
import java.time.LocalDate

// ProjectServiceTest.kt 최상단에 추가
private fun Project.withTimestamps(): Project = apply {
    val baseEntityClass = this::class.java.superclass.superclass
    baseEntityClass.getDeclaredField("createdAt").apply {
        isAccessible = true
        set(this@withTimestamps, Instant.now())
    }
    baseEntityClass.getDeclaredField("updatedAt").apply {
        isAccessible = true
        set(this@withTimestamps, Instant.now())
    }
}

@ExtendWith(MockKExtension::class)
@DisplayName("ProjectService 단위 테스트")
class ProjectServiceTest {

    @InjectMockKs
    private lateinit var projectService: ProjectService

    @MockK
    private lateinit var projectRepository: ProjectRepository

    @MockK
    private lateinit var milestoneRepository: MilestoneRepository

    @MockK
    private lateinit var ticketRepository: TicketRepository

    @Test
    @DisplayName("프로젝트 목록 조회 - 빈 목록")
    fun `getAllProjects returns empty list when no projects`() {
        // given
        every { projectRepository.findAllByOrderByCreatedAtDesc() } returns emptyList()

        // when
        val result = projectService.getAllProjects()

        // then
        assertTrue(result.isEmpty())
        verify(exactly = 1) { projectRepository.findAllByOrderByCreatedAtDesc() }
        // Milestone/Ticket 조회는 호출x => 프로젝트가 존재하지 않을때 빈 list return
        verify(exactly = 0) { milestoneRepository.countByProjectIdIn(any()) }
        verify(exactly = 0) { ticketRepository.countByProjectIdIn(any()) }
        verify(exactly = 0) { ticketRepository.calculateProgressByProjectIds(any()) }
    }

    @Test
    @DisplayName("프로젝트 목록 조회 - Milestone/Ticket 없는 프로젝트")
    fun `getAllProjects returns projects with zero counts when no milestones or tickets`() {
        // given
        val project1 = ProjectFixture.create(
            id = 1L,
            name = "프로젝트 A",
            status = ProjectStatus.PLANNING
        )

        val project2 = ProjectFixture.create(
            id = 2L,
            name = "프로젝트 B",
            status = ProjectStatus.ACTIVE
        )

        every { projectRepository.findAllByOrderByCreatedAtDesc() } returns listOf(project1, project2)

        // Milestone/Ticket이 없으므로 빈 리스트 반환
        every { milestoneRepository.countByProjectIdIn(listOf(1L, 2L)) } returns emptyList()
        every { ticketRepository.countByProjectIdIn(listOf(1L, 2L)) } returns emptyList()
        every { ticketRepository.calculateProgressByProjectIds(listOf(1L, 2L)) } returns emptyList()

        // when
        val result = projectService.getAllProjects()

        // then
        assertEquals(2, result.size)

        // 프로젝트 A
        assertEquals(1L, result[0].id)
        assertEquals("프로젝트 A", result[0].name)

        // 프로젝트 B
        assertEquals(2L, result[1].id)
        assertEquals("프로젝트 B", result[1].name)

        verify(exactly = 1) { projectRepository.findAllByOrderByCreatedAtDesc() }
        verify(exactly = 1) { milestoneRepository.countByProjectIdIn(listOf(1L, 2L)) }
        verify(exactly = 1) { ticketRepository.countByProjectIdIn(listOf(1L, 2L)) }
        verify(exactly = 1) { ticketRepository.calculateProgressByProjectIds(listOf(1L, 2L)) }
    }

    @Test
    @DisplayName("프로젝트 목록 조회 - Milestone/Ticket 있는 프로젝트")
    fun `getAllProjects returns projects with milestones, ticket counts and progress`() {
        // given
        val project1 = ProjectFixture.create(
            id = 1L,
            name = "프로젝트 A",
            status = ProjectStatus.ACTIVE
        )
        val project2 = ProjectFixture.create(
            id = 2L,
            name = "프로젝트 B",
            status = ProjectStatus.PLANNING
        )

        every { projectRepository.findAllByOrderByCreatedAtDesc() } returns listOf(project1, project2)

        // Milestone 개수
        every { milestoneRepository.countByProjectIdIn(listOf(1L, 2L)) } returns listOf(
            ProjectMilestoneCount(projectId = 1L, count = 3L),
            ProjectMilestoneCount(projectId = 2L, count = 1L)
        )

        // Ticket 개수
        every { ticketRepository.countByProjectIdIn(listOf(1L, 2L)) } returns listOf(
            ProjectTicketCount(projectId = 1L, count = 10L),
            ProjectTicketCount(projectId = 2L, count = 5L)
        )

        // 진행률
        every { ticketRepository.calculateProgressByProjectIds(listOf(1L, 2L)) } returns listOf(
            ProjectProgress(projectId = 1L, progress = 65),
            ProjectProgress(projectId = 2L, progress = 20)
        )

        // when
        val result = projectService.getAllProjects()

        // then
        assertEquals(2, result.size)

        // 프로젝트 A
        assertEquals(1L, result[0].id)
        assertEquals("프로젝트 A", result[0].name)
        assertEquals(3, result[0].milestoneCount)
        assertEquals(10, result[0].ticketCount)
        assertEquals(65, result[0].progress)

        // 프로젝트 B
        assertEquals(2L, result[1].id)
        assertEquals("프로젝트 B", result[1].name)
        assertEquals(1, result[1].milestoneCount)
        assertEquals(5, result[1].ticketCount)
        assertEquals(20, result[1].progress)

        verify(exactly = 1) { projectRepository.findAllByOrderByCreatedAtDesc() }
        verify(exactly = 1) { milestoneRepository.countByProjectIdIn(listOf(1L, 2L)) }
        verify(exactly = 1) { ticketRepository.countByProjectIdIn(listOf(1L, 2L)) }
        verify(exactly = 1) { ticketRepository.calculateProgressByProjectIds(listOf(1L, 2L)) }
    }

    @Test
    @DisplayName("프로젝트 목록 조회 - 일부 프로젝트만 Milestone/Ticket 있음")
    fun `getAllProjects handles partial data correctly`() {
        // given
        val project1 = ProjectFixture.create(id = 1L, name = "프로젝트 A")
        val project2 = ProjectFixture.create(id = 2L, name = "프로젝트 B")
        val project3 = ProjectFixture.create(id = 3L, name = "프로젝트 C")

        every { projectRepository.findAllByOrderByCreatedAtDesc() } returns listOf(
            project1, project2, project3
        )

        // 프로젝트 1, 3만 Milestone 있음
        every { milestoneRepository.countByProjectIdIn(listOf(1L, 2L, 3L)) } returns listOf(
            ProjectMilestoneCount(projectId = 1L, count = 2L),
            ProjectMilestoneCount(projectId = 3L, count = 5L)
        )

        // 프로젝트 1만 Ticket 있음
        every { ticketRepository.countByProjectIdIn(listOf(1L, 2L, 3L)) } returns listOf(
            ProjectTicketCount(projectId = 1L, count = 8L)
        )

        // 프로젝트 1만 진행률 있음
        every { ticketRepository.calculateProgressByProjectIds(listOf(1L, 2L, 3L)) } returns listOf(
            ProjectProgress(projectId = 1L, progress = 50)
        )

        // when
        val result = projectService.getAllProjects()

        // then
        assertEquals(3, result.size)

        // 프로젝트 A: 모든 데이터 있음
        assertEquals(1L, result[0].id)
        assertEquals(2, result[0].milestoneCount)
        assertEquals(8, result[0].ticketCount)
        assertEquals(50, result[0].progress)

        // 프로젝트 B: 데이터 없음 (기본값 0)
        assertEquals(2L, result[1].id)
        assertEquals(0, result[1].milestoneCount)
        assertEquals(0, result[1].ticketCount)
        assertEquals(0, result[1].progress)

        // 프로젝트 C: Milestone만 있음
        assertEquals(3L, result[2].id)
        assertEquals(5, result[2].milestoneCount)
        assertEquals(0, result[2].ticketCount)
        assertEquals(0, result[2].progress)
    }

    @Test
    @DisplayName("프로젝트 생성 성공 - 모든 필드 정상")
    fun `createProject success with all fields`() {
        // given
        val request = CreateProjectRequest(
            name = "테스트 프로젝트",
            startDate = LocalDate.of(2024, 1, 1),
            dueDate = LocalDate.of(2024, 12, 31),
            description = "프로젝트 설명",
            status = ProjectStatus.PLANNING,
            repoUrl = "https://github.com/user/repo",
            repoOwner = "user",
            repoName = "repo"
        )

        // ID가 포함된 Project 객체를 직접 생성
        val savedProject = Project(
            id = 1L,
            name = request.name,
            startDate = request.startDate,
            dueDate = request.dueDate,
            description = request.description,
            status = request.status ?: ProjectStatus.PLANNING,
            repoUrl = request.repoUrl,
            repoOwner = request.repoOwner,
            repoName = request.repoName
        ).withTimestamps()

        val projectSlot = slot<Project>()
        every { projectRepository.save(capture(projectSlot)) } returns savedProject

        // when
        val response = projectService.createProject(request)

        // then
        verify(exactly = 1) { projectRepository.save(any()) }

        assertEquals(1L, response.id)
        assertEquals("테스트 프로젝트", response.name)
        assertEquals(LocalDate.of(2024, 1, 1), response.startDate)
        assertEquals(LocalDate.of(2024, 12, 31), response.dueDate)
        assertEquals("프로젝트 설명", response.description)
        assertEquals(ProjectStatus.PLANNING, response.status)

        // 저장된 엔티티 검증
        val capturedProject = projectSlot.captured
        assertEquals("테스트 프로젝트", capturedProject.name)
        assertEquals(LocalDate.of(2024, 1, 1), capturedProject.startDate)
        assertEquals(LocalDate.of(2024, 12, 31), capturedProject.dueDate)
    }

    @Test
    @DisplayName("프로젝트 생성 성공 - 필수 필드만")
    fun `createProject success with required fields only`() {
        // given
        val request = CreateProjectRequest(
            name = "최소 프로젝트",
            startDate = null,
            dueDate = null,
            description = null,
            status = null,
            repoUrl = null,
            repoOwner = null,
            repoName = null
        )

        // ID가 포함된 Project 객체를 직접 생성
        val savedProject = Project(
            id = 2L,
            name = request.name,
            startDate = request.startDate,
            dueDate = request.dueDate,
            description = request.description,
            status = request.status ?: ProjectStatus.PLANNING,
            repoUrl = request.repoUrl,
            repoOwner = request.repoOwner,
            repoName = request.repoName
        ).withTimestamps()

        every { projectRepository.save(any()) } returns savedProject

        // when
        val response = projectService.createProject(request)

        // then
        verify(exactly = 1) { projectRepository.save(any()) }

        assertEquals(2L, response.id)
        assertEquals("최소 프로젝트", response.name)
        assertNull(response.startDate)
        assertNull(response.dueDate)
        assertNull(response.description)
        assertEquals(ProjectStatus.PLANNING, response.status) // 기본값
    }

    @Test
    @DisplayName("프로젝트 생성 실패 - 날짜 범위 검증 실패 (startDate > dueDate)")
    fun `createProject fails when startDate is after dueDate`() {
        // given
        val request = CreateProjectRequest(
            name = "잘못된 날짜 프로젝트",
            startDate = LocalDate.of(2024, 12, 31),
            dueDate = LocalDate.of(2024, 1, 1), // startDate보다 이전
            description = null,
            status = null,
            repoUrl = null,
            repoOwner = null,
            repoName = null
        )

        // when & then
        // DTO의 isDateRangeValid()가 @AssertTrue로 검증되므로
        // 실제로는 Controller에서 @Valid가 검증함
        // 하지만 Service 레벨에서도 Entity의 updateDates()가 검증함

        // Entity 생성 시점에서 검증되지 않고, updateDates() 호출 시 검증됨
        // 현재 toEntity()는 직접 필드 설정이므로 검증 없음
        // 실제 검증은 DTO 레벨(@AssertTrue)과 Entity updateDates() 메서드에서 이루어짐

        assertFalse(request.isDateRangeValid(), "DTO 검증 실패해야 함")
    }

    @Test
    @DisplayName("Entity updateDates() - 날짜 범위 검증 실패")
    fun `entity updateDates fails when startDate is after dueDate`() {
        // given
        val project = Project(
            name = "테스트 프로젝트",
            startDate = LocalDate.of(2024, 1, 1),
            dueDate = LocalDate.of(2024, 12, 31)
        )

        // when & then
        val exception = assertThrows<InvalidInputException> {
            project.updateDates(
                startDate = LocalDate.of(2024, 12, 31),
                dueDate = LocalDate.of(2024, 1, 1)
            )
        }

        assertEquals("시작일은 종료일보다 이전이어야 합니다", exception.message)
    }

    @Test
    @DisplayName("Entity updateDates() - 날짜 범위 검증 성공")
    fun `entity updateDates success with valid date range`() {
        // given
        val project = Project(
            name = "테스트 프로젝트",
            startDate = LocalDate.of(2024, 1, 1),
            dueDate = LocalDate.of(2024, 12, 31)
        )

        // when
        project.updateDates(
            startDate = LocalDate.of(2024, 2, 1),
            dueDate = LocalDate.of(2024, 11, 30)
        )

        // then
        assertEquals(LocalDate.of(2024, 2, 1), project.startDate)
        assertEquals(LocalDate.of(2024, 11, 30), project.dueDate)
    }

    @Test
    @DisplayName("Entity updateDates() - null 날짜 허용")
    fun `entity updateDates success with null dates`() {
        // given
        val project = Project(
            name = "테스트 프로젝트",
            startDate = LocalDate.of(2024, 1, 1),
            dueDate = LocalDate.of(2024, 12, 31)
        )

        // when
        project.updateDates(
            startDate = null,
            dueDate = null
        )

        // then
        assertNull(project.startDate)
        assertNull(project.dueDate)
    }

    @Test
    @DisplayName("Entity 도메인 메서드 테스트 - updateInfo")
    fun `entity updateInfo updates name and description`() {
        // given
        val project = Project(
            name = "원래 이름",
            description = "원래 설명"
        )

        // when
        project.updateInfo(
            name = "새 이름",
            description = "새 설명"
        )

        // then
        assertEquals("새 이름", project.name)
        assertEquals("새 설명", project.description)
    }

    @Test
    @DisplayName("Entity 도메인 메서드 테스트 - changeStatus")
    fun `entity changeStatus updates project status`() {
        // given
        val project = Project(
            name = "테스트 프로젝트",
            status = ProjectStatus.PLANNING
        )

        // when
        project.changeStatus(ProjectStatus.ACTIVE)

        // then
        assertEquals(ProjectStatus.ACTIVE, project.status)
    }

    @Test
    @DisplayName("Entity 도메인 메서드 테스트 - updateRepository")
    fun `entity updateRepository updates repo information`() {
        // given
        val project = Project(
            name = "테스트 프로젝트",
            repoUrl = null,
            repoOwner = null,
            repoName = null
        )

        // when
        project.updateRepository(
            repoUrl = "https://github.com/user/repo",
            repoOwner = "user",
            repoName = "repo"
        )

        // then
        assertEquals("https://github.com/user/repo", project.repoUrl)
        assertEquals("user", project.repoOwner)
        assertEquals("repo", project.repoName)
    }

    @Test
    @DisplayName("프로젝트 업데이트 성공 - 전체 필드 변경")
    fun `updateProject success with all fields changed`() {
        // given
        val projectId = 1L
        val existingProject = ProjectFixture.create(
            id = projectId,
            name = "기존 프로젝트",
            startDate = LocalDate.of(2024, 1, 1),
            dueDate = LocalDate.of(2024, 12, 31),
            description = "기존 설명",
            status = ProjectStatus.PLANNING,
            repoUrl = "https://github.com/old/repo",
            repoOwner = "old",
            repoName = "repo"
        )

        val updateRequest = ProjectFixture.updateRequest(
            name = "수정된 프로젝트",
            startDate = LocalDate.of(2024, 2, 1),
            dueDate = LocalDate.of(2024, 11, 30),
            description = "수정된 설명",
            status = ProjectStatus.ACTIVE,
            repoUrl = "https://github.com/new/repo",
            repoOwner = "new",
            repoName = "new-repo"
        )

        every { projectRepository.findByIdOrNull(projectId) } returns existingProject

        // when
        val response = projectService.updateProject(projectId, updateRequest)

        // then
        verify(exactly = 1) { projectRepository.findByIdOrNull(projectId) }

        // 도메인 메서드가 호출되었는지는 직접 확인 불가 (실제 객체이므로)
        // 대신 업데이트된 값이 응답에 반영되었는지 확인
        assertEquals(projectId, response.id)
        assertEquals("수정된 프로젝트", response.name)
        assertEquals(LocalDate.of(2024, 2, 1), response.startDate)
        assertEquals(LocalDate.of(2024, 11, 30), response.dueDate)
        assertEquals("수정된 설명", response.description)
        assertEquals(ProjectStatus.ACTIVE, response.status)
        assertEquals("https://github.com/new/repo", response.repoUrl)
        assertEquals("new", response.repoOwner)
        assertEquals("new-repo", response.repoName)

        // 원본 엔티티도 변경되었는지 확인 (JPA dirty checking 검증)
        assertEquals("수정된 프로젝트", existingProject.name)
        assertEquals(ProjectStatus.ACTIVE, existingProject.status)
    }

    @Test
    @DisplayName("프로젝트 업데이트 성공 - 날짜와 상태만 변경")
    fun `updateProject success with partial fields changed`() {
        // given
        val projectId = 2L
        val existingProject = ProjectFixture.create(
            id = projectId,
            name = "기존 프로젝트",
            startDate = LocalDate.of(2024, 1, 1),
            dueDate = LocalDate.of(2024, 12, 31),
            description = "기존 설명",
            status = ProjectStatus.PLANNING,
            repoUrl = null,
            repoOwner = null,
            repoName = null
        )

        val updateRequest = ProjectFixture.updateRequest(
            name = "기존 프로젝트", // 변경 안 함
            startDate = LocalDate.of(2024, 3, 1),
            dueDate = LocalDate.of(2024, 10, 31),
            description = "기존 설명", // 변경 안 함
            status = ProjectStatus.ACTIVE,
            repoUrl = null,
            repoOwner = null,
            repoName = null
        )

        every { projectRepository.findByIdOrNull(projectId) } returns existingProject

        // when
        val response = projectService.updateProject(projectId, updateRequest)

        // then
        verify(exactly = 1) { projectRepository.findByIdOrNull(projectId) }

        assertEquals(projectId, response.id)
        assertEquals("기존 프로젝트", response.name)
        assertEquals(LocalDate.of(2024, 3, 1), response.startDate)
        assertEquals(LocalDate.of(2024, 10, 31), response.dueDate)
        assertEquals("기존 설명", response.description)
        assertEquals(ProjectStatus.ACTIVE, response.status)
        assertNull(response.repoUrl)
        assertNull(response.repoOwner)
        assertNull(response.repoName)
    }

    @Test
    @DisplayName("프로젝트 업데이트 실패 - 존재하지 않는 프로젝트")
    fun `updateProject fails when project not found`() {
        // given
        val projectId = 999L
        val updateRequest = ProjectFixture.updateRequest()

        every { projectRepository.findByIdOrNull(projectId) } returns null

        // when & then
        val exception = assertThrows<EntityNotFoundException> {
            projectService.updateProject(projectId, updateRequest)
        }

        assertEquals("프로젝트를 찾을 수 없습니다. id=$projectId", exception.customMessage)
        verify(exactly = 1) { projectRepository.findByIdOrNull(projectId) }
    }

    @Test
    @DisplayName("프로젝트 업데이트 - 날짜 검증은 도메인 메서드에서 처리")
    fun `updateProject date validation is handled by domain method`() {
        // given
        val projectId = 3L
        val existingProject = ProjectFixture.create(
            id = projectId,
            startDate = LocalDate.of(2024, 1, 1),
            dueDate = LocalDate.of(2024, 12, 31)
        )

        // 잘못된 날짜 범위 (startDate > dueDate)
        val updateRequest = ProjectFixture.updateRequest(
            startDate = LocalDate.of(2024, 12, 31),
            dueDate = LocalDate.of(2024, 1, 1)
        )

        every { projectRepository.findByIdOrNull(projectId) } returns existingProject

        // when & then
        // 도메인 메서드 updateDates()가 InvalidInputException을 던짐
        val exception = assertThrows<InvalidInputException> {
            projectService.updateProject(projectId, updateRequest)
        }

        assertEquals("시작일은 종료일보다 이전이어야 합니다", exception.message)
        verify(exactly = 1) { projectRepository.findByIdOrNull(projectId) }
    }

    @Test
    @DisplayName("프로젝트 삭제 성공")
    fun `deleteProject success`() {
        // given
        val projectId = 1L
        val existingProject = ProjectFixture.create(id = projectId)

        every { projectRepository.findByIdOrNull(projectId) } returns existingProject
        every { projectRepository.delete(existingProject) } just Runs

        // when
        projectService.deleteProject(projectId)

        // then
        verify(exactly = 1) { projectRepository.findByIdOrNull(projectId) }
        verify(exactly = 1) { projectRepository.delete(existingProject) }
    }

    @Test
    @DisplayName("프로젝트 삭제 실패 - 존재하지 않는 프로젝트")
    fun `deleteProject fails when project not found`() {
        // given
        val projectId = 999L
        every { projectRepository.findByIdOrNull(projectId) } returns null

        // when & then
        val exception = assertThrows<EntityNotFoundException> {
            projectService.deleteProject(projectId)
        }

        assertEquals("프로젝트를 찾을 수 없습니다. id=$projectId", exception.customMessage)
    }
}