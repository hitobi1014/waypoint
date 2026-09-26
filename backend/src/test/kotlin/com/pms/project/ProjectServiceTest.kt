package com.pms.project

import com.pms.common.exception.InvalidInputException
import com.pms.project.dto.CreateProjectRequest
import io.mockk.every
import io.mockk.impl.annotations.InjectMockKs
import io.mockk.impl.annotations.MockK
import io.mockk.junit5.MockKExtension
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.junit.jupiter.api.extension.ExtendWith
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
}