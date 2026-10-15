package com.pms.milestone

import com.pms.milestone.fixture.MilestoneFixture
import io.mockk.every
import io.mockk.impl.annotations.InjectMockKs
import io.mockk.impl.annotations.MockK
import io.mockk.junit5.MockKExtension
import io.mockk.verify
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import java.time.LocalDate

@ExtendWith(MockKExtension::class)
@DisplayName("MilestoneService 단위 테스트")
class MilestoneServiceTest {

    @InjectMockKs
    private lateinit var milestoneService: MilestoneService

    @MockK
    private lateinit var milestoneRepository: MilestoneRepository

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
}
