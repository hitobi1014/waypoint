package com.pms.ticket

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

@SpringBootTest
@Transactional
@ActiveProfiles("test")
@DisplayName("TicketRepository JPQL 쿼리 통합 테스트")
class TicketRepositoryTest {

    @Autowired
    private lateinit var ticketRepository: TicketRepository

    @Autowired
    private lateinit var projectRepository: ProjectRepository

    @Autowired
    private lateinit var entityManager: EntityManager

    @BeforeEach
    fun setUp() {
        ticketRepository.deleteAll()
        projectRepository.deleteAll()
        entityManager.flush()
        entityManager.clear()
    }

    // ========================================
    // countByProjectIdIn 테스트
    // ========================================

    @Test
    @DisplayName("countByProjectIdIn - 단일 프로젝트의 티켓 개수 조회")
    fun `countByProjectIdIn returns correct count for single project`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 1"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 2"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 3"))
        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countByProjectIdIn(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(project.id!!, result[0].projectId)
        assertEquals(3L, result[0].count)
    }

    @Test
    @DisplayName("countByProjectIdIn - 여러 프로젝트의 티켓 개수 일괄 조회")
    fun `countByProjectIdIn returns counts for multiple projects`() {
        // given
        val project1 = projectRepository.save(Project(name = "프로젝트 A"))
        val project2 = projectRepository.save(Project(name = "프로젝트 B"))
        val project3 = projectRepository.save(Project(name = "프로젝트 C"))

        // 프로젝트 1: 5개
        repeat(5) { ticketRepository.save(Ticket(projectId = project1.id!!, title = "A-$it")) }
        // 프로젝트 2: 3개
        repeat(3) { ticketRepository.save(Ticket(projectId = project2.id!!, title = "B-$it")) }
        // 프로젝트 3: 1개
        ticketRepository.save(Ticket(projectId = project3.id!!, title = "C-1"))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countByProjectIdIn(listOf(project1.id!!, project2.id!!, project3.id!!))
            .sortedBy { it.projectId }

        // then
        assertEquals(3, result.size)

        assertEquals(project1.id!!, result[0].projectId)
        assertEquals(5L, result[0].count)

        assertEquals(project2.id!!, result[1].projectId)
        assertEquals(3L, result[1].count)

        assertEquals(project3.id!!, result[2].projectId)
        assertEquals(1L, result[2].count)
    }

    @Test
    @DisplayName("countByProjectIdIn - 티켓 없는 프로젝트는 결과에 포함되지 않음")
    fun `countByProjectIdIn excludes projects with no tickets`() {
        // given
        val project1 = projectRepository.save(Project(name = "프로젝트 A"))
        val project2 = projectRepository.save(Project(name = "프로젝트 B (티켓 없음)"))
        val project3 = projectRepository.save(Project(name = "프로젝트 C"))

        ticketRepository.save(Ticket(projectId = project1.id!!, title = "A-1"))
        ticketRepository.save(Ticket(projectId = project3.id!!, title = "C-1"))
        // project2는 티켓 없음

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countByProjectIdIn(listOf(project1.id!!, project2.id!!, project3.id!!))
            .sortedBy { it.projectId }

        // then
        assertEquals(2, result.size) // project2는 결과에 없음
        assertEquals(project1.id!!, result[0].projectId)
        assertEquals(project3.id!!, result[1].projectId)
    }

    @Test
    @DisplayName("countByProjectIdIn - Soft Delete된 티켓은 카운트되지 않음")
    fun `countByProjectIdIn excludes soft deleted tickets`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "활성 티켓 1"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "활성 티켓 2"))
        val ticketToDelete = ticketRepository.save(Ticket(projectId = project.id!!, title = "삭제될 티켓"))

        entityManager.flush()

        // Soft Delete
        ticketRepository.delete(ticketToDelete)
        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countByProjectIdIn(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(2L, result[0].count) // 삭제된 티켓 제외
    }

    // ========================================
    // calculateProgressByProjectIds 테스트
    // ========================================

    @Test
    @DisplayName("calculateProgressByProjectIds - DONE 0개일 때 0% 반환")
    fun `calculateProgressByProjectIds returns 0 percent when no tickets are done`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 1", status = TicketStatus.BACKLOG))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 2", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 3", status = TicketStatus.IN_PROGRESS))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 4", status = TicketStatus.REVIEW))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.calculateProgressByProjectIds(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(project.id!!, result[0].projectId)
        assertEquals(0, result[0].progress)
    }

    @Test
    @DisplayName("calculateProgressByProjectIds - DONE 100%일 때 100% 반환")
    fun `calculateProgressByProjectIds returns 100 percent when all tickets are done`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 2", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 3", status = TicketStatus.DONE))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.calculateProgressByProjectIds(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(project.id!!, result[0].projectId)
        assertEquals(100, result[0].progress)
    }

    @Test
    @DisplayName("calculateProgressByProjectIds - DONE 33% (3개 중 1개) - 소수점 버림 검증")
    fun `calculateProgressByProjectIds returns 33 percent when 1 of 3 tickets done`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 2", status = TicketStatus.IN_PROGRESS))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 3", status = TicketStatus.TODO))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.calculateProgressByProjectIds(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(project.id!!, result[0].projectId)
        assertEquals(33, result[0].progress) // 100/3 = 33.33... → 33 (CAST로 소수점 버림)
    }

    @Test
    @DisplayName("calculateProgressByProjectIds - DONE 50% (4개 중 2개)")
    fun `calculateProgressByProjectIds returns 50 percent when 2 of 4 tickets done`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 2", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 3", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 4", status = TicketStatus.BACKLOG))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.calculateProgressByProjectIds(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(project.id!!, result[0].projectId)
        assertEquals(50, result[0].progress)
    }

    @Test
    @DisplayName("calculateProgressByProjectIds - DONE 66% (3개 중 2개)")
    fun `calculateProgressByProjectIds returns 66 percent when 2 of 3 tickets done`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 2", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓 3", status = TicketStatus.TODO))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.calculateProgressByProjectIds(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(project.id!!, result[0].projectId)
        assertEquals(66, result[0].progress) // 200/3 = 66.66... → 66
    }

    @Test
    @DisplayName("calculateProgressByProjectIds - 여러 프로젝트 동시 조회 (각각 다른 진행률)")
    fun `calculateProgressByProjectIds returns different progress for multiple projects`() {
        // given
        val project1 = projectRepository.save(Project(name = "프로젝트 A"))
        val project2 = projectRepository.save(Project(name = "프로젝트 B"))
        val project3 = projectRepository.save(Project(name = "프로젝트 C"))

        // 프로젝트 1: 100% (2개 중 2개 DONE)
        ticketRepository.save(Ticket(projectId = project1.id!!, title = "A-1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project1.id!!, title = "A-2", status = TicketStatus.DONE))

        // 프로젝트 2: 50% (4개 중 2개 DONE)
        ticketRepository.save(Ticket(projectId = project2.id!!, title = "B-1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project2.id!!, title = "B-2", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project2.id!!, title = "B-3", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project2.id!!, title = "B-4", status = TicketStatus.BACKLOG))

        // 프로젝트 3: 0% (3개 중 0개 DONE)
        ticketRepository.save(Ticket(projectId = project3.id!!, title = "C-1", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project3.id!!, title = "C-2", status = TicketStatus.IN_PROGRESS))
        ticketRepository.save(Ticket(projectId = project3.id!!, title = "C-3", status = TicketStatus.REVIEW))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.calculateProgressByProjectIds(
            listOf(project1.id!!, project2.id!!, project3.id!!)
        ).sortedBy { it.projectId }

        // then
        assertEquals(3, result.size)

        assertEquals(project1.id!!, result[0].projectId)
        assertEquals(100, result[0].progress)

        assertEquals(project2.id!!, result[1].projectId)
        assertEquals(50, result[1].progress)

        assertEquals(project3.id!!, result[2].projectId)
        assertEquals(0, result[2].progress)
    }

    @Test
    @DisplayName("calculateProgressByProjectIds - 티켓 없는 프로젝트는 결과에 포함되지 않음")
    fun `calculateProgressByProjectIds excludes projects with no tickets`() {
        // given
        val project1 = projectRepository.save(Project(name = "프로젝트 A"))
        val project2 = projectRepository.save(Project(name = "프로젝트 B (티켓 없음)"))
        val project3 = projectRepository.save(Project(name = "프로젝트 C"))

        ticketRepository.save(Ticket(projectId = project1.id!!, title = "A-1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project3.id!!, title = "C-1", status = TicketStatus.TODO))
        // project2는 티켓 없음

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.calculateProgressByProjectIds(
            listOf(project1.id!!, project2.id!!, project3.id!!)
        ).sortedBy { it.projectId }

        // then
        assertEquals(2, result.size) // project2는 결과에 없음
        assertEquals(project1.id!!, result[0].projectId)
        assertEquals(project3.id!!, result[1].projectId)
    }

    @Test
    @DisplayName("calculateProgressByProjectIds - Soft Delete된 티켓은 계산에서 제외")
    fun `calculateProgressByProjectIds excludes soft deleted tickets`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "활성 DONE", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "활성 TODO", status = TicketStatus.TODO))
        val ticketToDelete1 = ticketRepository.save(Ticket(projectId = project.id!!, title = "삭제될 DONE", status = TicketStatus.DONE))
        val ticketToDelete2 = ticketRepository.save(Ticket(projectId = project.id!!, title = "삭제될 TODO", status = TicketStatus.TODO))

        entityManager.flush()

        // Soft Delete: 2개 삭제 (DONE 1개, TODO 1개)
        ticketRepository.delete(ticketToDelete1)
        ticketRepository.delete(ticketToDelete2)
        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.calculateProgressByProjectIds(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(project.id!!, result[0].projectId)
        // 남은 티켓: DONE 1개, TODO 1개 → 50%
        assertEquals(50, result[0].progress)
    }

    @Test
    @DisplayName("calculateProgressByProjectIds - 모든 TicketStatus 타입 검증")
    fun `calculateProgressByProjectIds handles all ticket status types`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        // 5가지 상태 각 1개씩
        ticketRepository.save(Ticket(projectId = project.id!!, title = "BACKLOG", status = TicketStatus.BACKLOG))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "TODO", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "IN_PROGRESS", status = TicketStatus.IN_PROGRESS))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "REVIEW", status = TicketStatus.REVIEW))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "DONE", status = TicketStatus.DONE))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.calculateProgressByProjectIds(listOf(project.id!!))

        // then
        assertEquals(1, result.size)
        assertEquals(project.id!!, result[0].projectId)
        assertEquals(20, result[0].progress) // 1/5 * 100 = 20
    }
}
