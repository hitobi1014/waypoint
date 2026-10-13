package com.pms.milestone

import com.pms.project.Project
import com.pms.project.ProjectRepository
import jakarta.persistence.EntityManager
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.context.ActiveProfiles
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate

@SpringBootTest
@Transactional
@ActiveProfiles("test")
@DisplayName("MilestoneRepository 통합 테스트")
class MilestoneRepositoryTest {

    @Autowired
    private lateinit var milestoneRepository: MilestoneRepository

    @Autowired
    private lateinit var projectRepository: ProjectRepository

    @Autowired
    private lateinit var entityManager: EntityManager

    @BeforeEach
    fun setUp() {
        milestoneRepository.deleteAll()
        projectRepository.deleteAll()
        entityManager.flush()
        entityManager.clear()
    }

    // ========================================
    // findByProjectId 테스트
    // ========================================

    @Test
    @DisplayName("findByProjectId - 프로젝트별 마일스톤 조회")
    fun `findByProjectId returns milestones for project`() {
        // given
        val project1 = projectRepository.save(Project(name = "프로젝트 A"))
        val project2 = projectRepository.save(Project(name = "프로젝트 B"))

        // 프로젝트 1의 마일스톤 3개
        val milestone1 = milestoneRepository.save(
            Milestone(
                projectId = project1.id!!,
                title = "MVP 출시",
                status = MilestoneStatus.IN_PROGRESS,
                startDate = LocalDate.of(2024, 1, 1),
                dueDate = LocalDate.of(2024, 3, 31)
            )
        )
        val milestone2 = milestoneRepository.save(
            Milestone(
                projectId = project1.id!!,
                title = "베타 테스트",
                status = MilestoneStatus.PLANNED,
                startDate = LocalDate.of(2024, 4, 1),
                dueDate = LocalDate.of(2024, 6, 30)
            )
        )
        val milestone3 = milestoneRepository.save(
            Milestone(
                projectId = project1.id!!,
                title = "정식 출시",
                status = MilestoneStatus.PLANNED,
                dueDate = LocalDate.of(2024, 12, 31)
            )
        )

        // 프로젝트 2의 마일스톤 1개
        milestoneRepository.save(
            Milestone(
                projectId = project2.id!!,
                title = "프로젝트 B 마일스톤",
                status = MilestoneStatus.PLANNED
            )
        )

        entityManager.flush()
        entityManager.clear()

        // when
        val result = milestoneRepository.findByProjectId(project1.id!!)

        // then
        assertEquals(3, result.size)

        val titles = result.map { it.title }
        assertTrue(titles.contains("MVP 출시"))
        assertTrue(titles.contains("베타 테스트"))
        assertTrue(titles.contains("정식 출시"))

        // 모두 project1에 속해야 함
        result.forEach { milestone ->
            assertEquals(project1.id!!, milestone.projectId)
        }
    }

    @Test
    @DisplayName("findByProjectId - 마일스톤 없으면 빈 리스트 반환")
    fun `findByProjectId returns empty list when no milestones`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        entityManager.flush()
        entityManager.clear()

        // when
        val result = milestoneRepository.findByProjectId(project.id!!)

        // then
        assertTrue(result.isEmpty())
    }

    @Test
    @DisplayName("findByProjectId - Soft Delete된 마일스톤 제외")
    fun `findByProjectId excludes soft deleted milestones`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        milestoneRepository.save(
            Milestone(
                projectId = project.id!!,
                title = "활성 마일스톤 1",
                status = MilestoneStatus.PLANNED
            )
        )
        milestoneRepository.save(
            Milestone(
                projectId = project.id!!,
                title = "활성 마일스톤 2",
                status = MilestoneStatus.IN_PROGRESS
            )
        )
        val milestoneToDelete = milestoneRepository.save(
            Milestone(
                projectId = project.id!!,
                title = "삭제될 마일스톤",
                status = MilestoneStatus.PLANNED
            )
        )

        entityManager.flush()

        // Soft Delete
        milestoneRepository.delete(milestoneToDelete)
        entityManager.flush()
        entityManager.clear()

        // when
        val result = milestoneRepository.findByProjectId(project.id!!)

        // then
        assertEquals(2, result.size)

        val titles = result.map { it.title }
        assertTrue(titles.contains("활성 마일스톤 1"))
        assertTrue(titles.contains("활성 마일스톤 2"))
        assertFalse(titles.contains("삭제될 마일스톤"))
    }

    @Test
    @DisplayName("findByProjectId - 다양한 상태의 마일스톤 모두 조회")
    fun `findByProjectId returns milestones with all statuses`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        milestoneRepository.save(
            Milestone(
                projectId = project.id!!,
                title = "계획된 마일스톤",
                status = MilestoneStatus.PLANNED
            )
        )
        milestoneRepository.save(
            Milestone(
                projectId = project.id!!,
                title = "진행 중 마일스톤",
                status = MilestoneStatus.IN_PROGRESS
            )
        )
        milestoneRepository.save(
            Milestone(
                projectId = project.id!!,
                title = "완료된 마일스톤",
                status = MilestoneStatus.DONE
            )
        )

        entityManager.flush()
        entityManager.clear()

        // when
        val result = milestoneRepository.findByProjectId(project.id!!)

        // then
        assertEquals(3, result.size)

        val statuses = result.map { it.status }.toSet()
        assertEquals(3, statuses.size)
        assertTrue(statuses.contains(MilestoneStatus.PLANNED))
        assertTrue(statuses.contains(MilestoneStatus.IN_PROGRESS))
        assertTrue(statuses.contains(MilestoneStatus.DONE))
    }

    // ========================================
    // countByProjectIdIn 테스트 (기존 메서드)
    // ========================================

    @Test
    @DisplayName("countByProjectIdIn - 여러 프로젝트의 마일스톤 개수 일괄 조회")
    fun `countByProjectIdIn returns counts for multiple projects`() {
        // given
        val project1 = projectRepository.save(Project(name = "프로젝트 A"))
        val project2 = projectRepository.save(Project(name = "프로젝트 B"))
        val project3 = projectRepository.save(Project(name = "프로젝트 C"))

        // 프로젝트 1: 3개
        repeat(3) {
            milestoneRepository.save(
                Milestone(
                    projectId = project1.id!!,
                    title = "A-$it",
                    status = MilestoneStatus.PLANNED
                )
            )
        }

        // 프로젝트 2: 2개
        repeat(2) {
            milestoneRepository.save(
                Milestone(
                    projectId = project2.id!!,
                    title = "B-$it",
                    status = MilestoneStatus.PLANNED
                )
            )
        }

        // 프로젝트 3: 0개 (마일스톤 없음)

        entityManager.flush()
        entityManager.clear()

        // when
        val result = milestoneRepository.countByProjectIdIn(listOf(project1.id!!, project2.id!!, project3.id!!))
            .sortedBy { it.projectId }

        // then
        assertEquals(2, result.size) // project3는 결과에 없음

        assertEquals(project1.id!!, result[0].projectId)
        assertEquals(3L, result[0].count)

        assertEquals(project2.id!!, result[1].projectId)
        assertEquals(2L, result[1].count)
    }

    @Test
    @DisplayName("countByProjectIdIn - Soft Delete된 마일스톤 제외")
    fun `countByProjectIdIn excludes soft deleted milestones`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        milestoneRepository.save(
            Milestone(
                projectId = project.id!!,
                title = "활성 마일스톤 1",
                status = MilestoneStatus.PLANNED
            )
        )
        milestoneRepository.save(
            Milestone(
                projectId = project.id!!,
                title = "활성 마일스톤 2",
                status = MilestoneStatus.PLANNED
            )
        )
        val milestoneToDelete = milestoneRepository.save(
            Milestone(
                projectId = project.id!!,
                title = "삭제될 마일스톤",
                status = MilestoneStatus.PLANNED
            )
        )

        entityManager.flush()

        // Soft Delete
        milestoneRepository.delete(milestoneToDelete)
        entityManager.flush()
        entityManager.clear()

        // when
        val result = milestoneRepository.countByProjectIdIn(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(project.id!!, result[0].projectId)
        assertEquals(2L, result[0].count) // 삭제된 마일스톤 제외
    }
}
