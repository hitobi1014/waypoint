package com.pms.milestone

import com.pms.common.exception.EntityNotFoundException
import com.pms.common.exception.InvalidInputException
import com.pms.milestone.fixture.MilestoneFixture
import com.pms.project.ProjectRepository
import com.pms.project.fixture.ProjectFixture
import io.mockk.every
import io.mockk.impl.annotations.InjectMockKs
import io.mockk.impl.annotations.MockK
import io.mockk.junit5.MockKExtension
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import java.time.LocalDate
import java.util.Optional

@ExtendWith(MockKExtension::class)
@DisplayName("MilestoneService 단위 테스트")
class MilestoneServiceTest {

    @InjectMockKs
    private lateinit var milestoneService: MilestoneService

    @MockK
    private lateinit var milestoneRepository: MilestoneRepository

    @MockK
    private lateinit var projectRepository: ProjectRepository

    @Test
    @DisplayName("getMilestones - 빈 목록 반환")
    fun `getMilestones returns empty list when no milestones`() {
        // given
        val projectId = 1L
        every { milestoneRepository.findByProjectId(projectId) } returns emptyList()

        // when
        val result = milestoneService.getMilestones(projectId)

        // then
        assertTrue(result.isEmpty())
        verify(exactly = 1) { milestoneRepository.findByProjectId(projectId) }
    }

    @Test
    @DisplayName("getMilestones - 단일 마일스톤 조회")
    fun `getMilestones returns single milestone`() {
        // given
        val projectId = 1L
        val milestone = MilestoneFixture.create(
            id = 1L,
            projectId = projectId,
            title = "MVP 출시",
            description = "최소 기능 제품 출시",
            startDate = LocalDate.of(2024, 1, 1),
            dueDate = LocalDate.of(2024, 6, 30),
            status = MilestoneStatus.IN_PROGRESS
        )

        every { milestoneRepository.findByProjectId(projectId) } returns listOf(milestone)

        // when
        val result = milestoneService.getMilestones(projectId)

        // then
        assertEquals(1, result.size)

        val response = result[0]
        assertEquals(1L, response.id)
        assertEquals(projectId, response.projectId)
        assertEquals("MVP 출시", response.title)
        assertEquals("최소 기능 제품 출시", response.description)
        assertEquals(LocalDate.of(2024, 1, 1), response.startDate)
        assertEquals(LocalDate.of(2024, 6, 30), response.dueDate)
        assertEquals(MilestoneStatus.IN_PROGRESS, response.status)

        verify(exactly = 1) { milestoneRepository.findByProjectId(projectId) }
    }

    @Test
    @DisplayName("getMilestones - 여러 마일스톤 조회")
    fun `getMilestones returns multiple milestones`() {
        // given
        val projectId = 1L
        val milestones = listOf(
            MilestoneFixture.create(
                id = 1L,
                projectId = projectId,
                title = "MVP 출시",
                status = MilestoneStatus.DONE,
                dueDate = LocalDate.of(2024, 6, 30)
            ),
            MilestoneFixture.create(
                id = 2L,
                projectId = projectId,
                title = "베타 테스트",
                status = MilestoneStatus.IN_PROGRESS,
                dueDate = LocalDate.of(2024, 9, 30)
            ),
            MilestoneFixture.create(
                id = 3L,
                projectId = projectId,
                title = "정식 출시",
                status = MilestoneStatus.PLANNED,
                dueDate = LocalDate.of(2024, 12, 31)
            )
        )

        every { milestoneRepository.findByProjectId(projectId) } returns milestones

        // when
        val result = milestoneService.getMilestones(projectId)

        // then
        assertEquals(3, result.size)

        assertEquals(1L, result[0].id)
        assertEquals("MVP 출시", result[0].title)
        assertEquals(MilestoneStatus.DONE, result[0].status)

        assertEquals(2L, result[1].id)
        assertEquals("베타 테스트", result[1].title)
        assertEquals(MilestoneStatus.IN_PROGRESS, result[1].status)

        assertEquals(3L, result[2].id)
        assertEquals("정식 출시", result[2].title)
        assertEquals(MilestoneStatus.PLANNED, result[2].status)

        verify(exactly = 1) { milestoneRepository.findByProjectId(projectId) }
    }

    @Test
    @DisplayName("getMilestones - null 값이 있는 마일스톤 조회")
    fun `getMilestones handles nullable fields correctly`() {
        // given
        val projectId = 1L
        val milestone = MilestoneFixture.create(
            id = 1L,
            projectId = projectId,
            title = "유연한 마일스톤",
            description = null,
            startDate = null,
            dueDate = null,
            status = MilestoneStatus.PLANNED
        )

        every { milestoneRepository.findByProjectId(projectId) } returns listOf(milestone)

        // when
        val result = milestoneService.getMilestones(projectId)

        // then
        assertEquals(1, result.size)

        val response = result[0]
        assertEquals(1L, response.id)
        assertEquals("유연한 마일스톤", response.title)
        assertNull(response.description)
        assertNull(response.startDate)
        assertNull(response.dueDate)
        assertEquals(MilestoneStatus.PLANNED, response.status)

        verify(exactly = 1) { milestoneRepository.findByProjectId(projectId) }
    }

    @Test
    @DisplayName("getMilestones - 다른 프로젝트 ID로 조회")
    fun `getMilestones with different project IDs`() {
        // given
        val projectId1 = 1L
        val projectId2 = 2L

        val milestonesForProject1 = listOf(
            MilestoneFixture.create(id = 1L, projectId = projectId1, title = "프로젝트 1 마일스톤")
        )

        val milestonesForProject2 = listOf(
            MilestoneFixture.create(id = 2L, projectId = projectId2, title = "프로젝트 2 마일스톤 A"),
            MilestoneFixture.create(id = 3L, projectId = projectId2, title = "프로젝트 2 마일스톤 B")
        )

        every { milestoneRepository.findByProjectId(projectId1) } returns milestonesForProject1
        every { milestoneRepository.findByProjectId(projectId2) } returns milestonesForProject2

        // when
        val result1 = milestoneService.getMilestones(projectId1)
        val result2 = milestoneService.getMilestones(projectId2)

        // then
        assertEquals(1, result1.size)
        assertEquals("프로젝트 1 마일스톤", result1[0].title)

        assertEquals(2, result2.size)
        assertEquals("프로젝트 2 마일스톤 A", result2[0].title)
        assertEquals("프로젝트 2 마일스톤 B", result2[1].title)

        verify(exactly = 1) { milestoneRepository.findByProjectId(projectId1) }
        verify(exactly = 1) { milestoneRepository.findByProjectId(projectId2) }
    }

    @Test
    @DisplayName("getMilestones - 모든 상태 값 테스트")
    fun `getMilestones with all status types`() {
        // given
        val projectId = 1L
        val milestones = listOf(
            MilestoneFixture.create(id = 1L, projectId = projectId, title = "계획됨", status = MilestoneStatus.PLANNED),
            MilestoneFixture.create(id = 2L, projectId = projectId, title = "진행중", status = MilestoneStatus.IN_PROGRESS),
            MilestoneFixture.create(id = 3L, projectId = projectId, title = "완료", status = MilestoneStatus.DONE)
        )

        every { milestoneRepository.findByProjectId(projectId) } returns milestones

        // when
        val result = milestoneService.getMilestones(projectId)

        // then
        assertEquals(3, result.size)
        assertEquals(MilestoneStatus.PLANNED, result[0].status)
        assertEquals(MilestoneStatus.IN_PROGRESS, result[1].status)
        assertEquals(MilestoneStatus.DONE, result[2].status)

        verify(exactly = 1) { milestoneRepository.findByProjectId(projectId) }
    }

    // ---------- createMilestone ----------

    /** 프로젝트 존재를 확인하고, save()가 받은 Entity에 id를 부여해 반환하는 stub */
    private fun stubSave(savedId: Long = 10L) = slot<Milestone>().also { captured ->
        every { projectRepository.findById(any()) } returns Optional.of(ProjectFixture.create())
        every { milestoneRepository.save(capture(captured)) } answers {
            val m = captured.captured
            MilestoneFixture.create(
                id = savedId,
                projectId = m.projectId,
                title = m.title,
                description = m.description,
                startDate = m.startDate,
                dueDate = m.dueDate,
                status = m.status,
            )
        }
    }

    @Test
    @DisplayName("createMilestone - 모든 필드가 있는 요청이면 저장 후 응답으로 매핑")
    fun `createMilestone saves and maps all fields`() {
        // given
        val request = MilestoneFixture.createRequest(
            projectId = 2L,
            title = "MVP 출시",
            description = "최소 기능 제품 출시",
            startDate = LocalDate.parse("2024-01-01"),
            dueDate = LocalDate.parse("2024-06-30"),
        )
        val saved = stubSave(savedId = 10L)

        // when
        val response = milestoneService.createMilestone(request)

        // then - 저장된 Entity
        assertEquals(2L, saved.captured.projectId)
        assertEquals("MVP 출시", saved.captured.title)
        assertEquals("최소 기능 제품 출시", saved.captured.description)
        assertEquals(LocalDate.of(2024, 1, 1), saved.captured.startDate)
        assertEquals(LocalDate.of(2024, 6, 30), saved.captured.dueDate)

        // then - 응답
        assertEquals(10L, response.id)
        assertEquals(2L, response.projectId)
        assertEquals("MVP 출시", response.title)
        assertEquals("최소 기능 제품 출시", response.description)
        assertEquals(LocalDate.of(2024, 1, 1), response.startDate)
        assertEquals(LocalDate.of(2024, 6, 30), response.dueDate)

        verify(exactly = 1) { milestoneRepository.save(any()) }
    }

    @Test
    @DisplayName("createMilestone - startDate, dueDate 모두 null")
    fun `createMilestone with null dates`() {
        // given
        val request = MilestoneFixture.createRequest(startDate = null, dueDate = null)
        val saved = stubSave()

        // when
        val response = milestoneService.createMilestone(request)

        // then
        assertNull(saved.captured.startDate)
        assertNull(saved.captured.dueDate)
        assertNull(response.startDate)
        assertNull(response.dueDate)
        verify(exactly = 1) { milestoneRepository.save(any()) }
    }

    @Test
    @DisplayName("createMilestone - startDate만 있는 경우")
    fun `createMilestone with only startDate`() {
        // given
        val request = MilestoneFixture.createRequest(
            startDate = LocalDate.parse("2024-03-01"),
            dueDate = null,
        )
        stubSave()

        // when
        val response = milestoneService.createMilestone(request)

        // then
        assertEquals(LocalDate.of(2024, 3, 1), response.startDate)
        assertNull(response.dueDate)
    }

    @Test
    @DisplayName("createMilestone - dueDate만 있는 경우")
    fun `createMilestone with only dueDate`() {
        // given
        val request = MilestoneFixture.createRequest(
            startDate = null,
            dueDate = LocalDate.parse("2024-09-30"),
        )
        stubSave()

        // when
        val response = milestoneService.createMilestone(request)

        // then
        assertNull(response.startDate)
        assertEquals(LocalDate.of(2024, 9, 30), response.dueDate)
    }

    @Test
    @DisplayName("createMilestone - description이 null이면 null로 저장")
    fun `createMilestone with null description`() {
        // given
        val request = MilestoneFixture.createRequest(description = null)
        val saved = stubSave()

        // when
        val response = milestoneService.createMilestone(request)

        // then
        assertNull(saved.captured.description)
        assertNull(response.description)
    }

    @Test
    @DisplayName("createMilestone - 생성 시 상태는 항상 PLANNED")
    fun `createMilestone always starts as PLANNED`() {
        // given
        val request = MilestoneFixture.createRequest()
        val saved = stubSave()

        // when
        val response = milestoneService.createMilestone(request)

        // then
        assertEquals(MilestoneStatus.PLANNED, saved.captured.status)
        assertEquals(MilestoneStatus.PLANNED, response.status)
    }

    @Test
    @DisplayName("createMilestone - 프로젝트가 없으면 EntityNotFoundException, 저장하지 않음")
    fun `createMilestone throws when project not found`() {
        // given
        val request = MilestoneFixture.createRequest(projectId = 999L)
        every { projectRepository.findById(999L) } returns Optional.empty()

        // when & then
        assertThrows(EntityNotFoundException::class.java) {
            milestoneService.createMilestone(request)
        }
        verify(exactly = 0) { milestoneRepository.save(any()) }
    }

    @Test
    @DisplayName("createMilestone - 프로젝트 기간을 벗어나면 InvalidInputException, 저장하지 않음")
    fun `createMilestone throws when out of project period`() {
        // given - 프로젝트 기간: 2024-01-01 ~ 2024-12-31
        val request = MilestoneFixture.createRequest(dueDate = LocalDate.parse("2025-01-01"))
        every { projectRepository.findById(any()) } returns Optional.of(ProjectFixture.create())

        // when & then
        assertThrows(InvalidInputException::class.java) {
            milestoneService.createMilestone(request)
        }
        verify(exactly = 0) { milestoneRepository.save(any()) }
    }

    // ---------- updateMilestone ----------

    private fun stubUpdateTargets(milestone: Milestone = MilestoneFixture.create(id = 5L, projectId = 1L)) {
        every { milestoneRepository.findById(milestone.id!!) } returns Optional.of(milestone)
        every { projectRepository.findById(milestone.projectId) } returns Optional.of(ProjectFixture.create())
    }

    @Test
    @DisplayName("updateMilestone - 전체 필드를 수정하고 상태도 자유롭게 변경")
    fun `updateMilestone updates all fields`() {
        // given
        val milestone = MilestoneFixture.create(id = 5L, projectId = 1L, status = MilestoneStatus.DONE)
        stubUpdateTargets(milestone)
        val request = MilestoneFixture.updateRequest(
            title = "수정된 제목",
            description = "수정된 설명",
            startDate = LocalDate.parse("2024-02-01"),
            dueDate = LocalDate.parse("2024-03-31"),
            status = MilestoneStatus.PLANNED,
        )

        // when
        val response = milestoneService.updateMilestone(5L, request)

        // then
        assertEquals(5L, response.id)
        assertEquals(1L, response.projectId)
        assertEquals("수정된 제목", response.title)
        assertEquals("수정된 설명", response.description)
        assertEquals(LocalDate.of(2024, 2, 1), response.startDate)
        assertEquals(LocalDate.of(2024, 3, 31), response.dueDate)
        assertEquals(MilestoneStatus.PLANNED, response.status)
        verify(exactly = 0) { milestoneRepository.save(any()) }
    }

    @Test
    @DisplayName("updateMilestone - 날짜와 설명을 null로 비울 수 있음")
    fun `updateMilestone clears dates and description`() {
        // given
        stubUpdateTargets()
        val request = MilestoneFixture.updateRequest(description = null, startDate = null, dueDate = null)

        // when
        val response = milestoneService.updateMilestone(5L, request)

        // then
        assertNull(response.description)
        assertNull(response.startDate)
        assertNull(response.dueDate)
    }

    @Test
    @DisplayName("updateMilestone - 마일스톤이 없으면 EntityNotFoundException")
    fun `updateMilestone throws when milestone not found`() {
        // given
        every { milestoneRepository.findById(999L) } returns Optional.empty()

        // when & then
        assertThrows(EntityNotFoundException::class.java) {
            milestoneService.updateMilestone(999L, MilestoneFixture.updateRequest())
        }
    }

    @Test
    @DisplayName("updateMilestone - 시작일이 종료일보다 늦으면 InvalidInputException")
    fun `updateMilestone throws when start after due`() {
        // given
        stubUpdateTargets()
        val request = MilestoneFixture.updateRequest(
            startDate = LocalDate.parse("2024-06-01"),
            dueDate = LocalDate.parse("2024-05-01"),
        )

        // when & then
        assertThrows(InvalidInputException::class.java) {
            milestoneService.updateMilestone(5L, request)
        }
    }

    @Test
    @DisplayName("updateMilestone - 프로젝트 기간을 벗어나면 InvalidInputException")
    fun `updateMilestone throws when out of project period`() {
        // given - 프로젝트 기간: 2024-01-01 ~ 2024-12-31
        stubUpdateTargets()
        val request = MilestoneFixture.updateRequest(startDate = LocalDate.parse("2023-12-31"))

        // when & then
        assertThrows(InvalidInputException::class.java) {
            milestoneService.updateMilestone(5L, request)
        }
    }

    @Test
    @DisplayName("updateMilestone - 프로젝트 기간이 비어 있으면 기간 검증을 하지 않음")
    fun `updateMilestone skips period check when project has no dates`() {
        // given
        val milestone = MilestoneFixture.create(id = 5L, projectId = 1L)
        every { milestoneRepository.findById(5L) } returns Optional.of(milestone)
        every { projectRepository.findById(1L) } returns
            Optional.of(ProjectFixture.create(startDate = null, dueDate = null))
        val request = MilestoneFixture.updateRequest(
            startDate = LocalDate.parse("2030-01-01"),
            dueDate = LocalDate.parse("2030-12-31"),
        )

        // when
        val response = milestoneService.updateMilestone(5L, request)

        // then
        assertEquals(LocalDate.of(2030, 1, 1), response.startDate)
    }

    // ---------- deleteMilestone ----------

    @Test
    @DisplayName("deleteMilestone - 마일스톤이 있으면 repository.delete 호출 (soft delete는 @SQLDelete가 처리)")
    fun `deleteMilestone deletes found milestone`() {
        // given
        val milestone = MilestoneFixture.create(id = 5L)
        every { milestoneRepository.findById(5L) } returns Optional.of(milestone)
        every { milestoneRepository.delete(milestone) } returns Unit

        // when
        milestoneService.deleteMilestone(5L)

        // then
        verify(exactly = 1) { milestoneRepository.delete(milestone) }
    }

    @Test
    @DisplayName("deleteMilestone - 마일스톤이 없으면 EntityNotFoundException, 삭제하지 않음")
    fun `deleteMilestone throws when milestone not found`() {
        // given
        every { milestoneRepository.findById(999L) } returns Optional.empty()

        // when & then
        assertThrows(EntityNotFoundException::class.java) {
            milestoneService.deleteMilestone(999L)
        }
        verify(exactly = 0) { milestoneRepository.delete(any()) }
    }
}
