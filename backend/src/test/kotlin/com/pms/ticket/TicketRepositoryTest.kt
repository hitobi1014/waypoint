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

    // ========================================
    // countByProjectIdGroupByStatus 테스트
    // ========================================

    @Test
    @DisplayName("countByProjectIdGroupByStatus - 상태별 티켓 개수 조회")
    fun `countByProjectIdGroupByStatus returns count for each status`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        // 상태별 티켓 생성
        ticketRepository.save(Ticket(projectId = project.id!!, title = "BACKLOG-1", status = TicketStatus.BACKLOG))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "BACKLOG-2", status = TicketStatus.BACKLOG))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "TODO-1", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "TODO-2", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "IN_PROGRESS-1", status = TicketStatus.IN_PROGRESS))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "DONE-1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "DONE-2", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "DONE-3", status = TicketStatus.DONE))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countByProjectIdGroupByStatus(project.id!!)
            .associate { it.status to it.count }

        // then
        assertEquals(2L, result[TicketStatus.BACKLOG])
        assertEquals(2L, result[TicketStatus.TODO])
        assertEquals(1L, result[TicketStatus.IN_PROGRESS])
        assertNull(result[TicketStatus.REVIEW]) // 0개인 상태는 결과에 없음
        assertEquals(3L, result[TicketStatus.DONE])
    }

    @Test
    @DisplayName("countByProjectIdGroupByStatus - 티켓 없으면 빈 리스트")
    fun `countByProjectIdGroupByStatus returns empty list when no tickets`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countByProjectIdGroupByStatus(project.id!!)

        // then
        assertTrue(result.isEmpty())
    }

    // ========================================
    // findTop5ByProjectIdAndStatusNotOrderByUpdatedAtDesc 테스트
    // ========================================

    @Test
    @DisplayName("findTop5ByProjectIdAndStatusNotOrderByUpdatedAtDesc - DONE 제외 최근 5개 조회")
    fun `findTop5ByProjectIdAndStatusNotOrderByUpdatedAtDesc returns recent active tickets`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        // 티켓 생성 (updatedAt은 생성 순서대로 자동 설정됨)
        val ticket1 = ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓1", status = TicketStatus.TODO))
        Thread.sleep(10) // updatedAt 차이를 두기 위한 대기
        val ticket2 = ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓2", status = TicketStatus.BACKLOG))
        Thread.sleep(10)
        val ticket3 = ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓3", status = TicketStatus.DONE))
        Thread.sleep(10)
        val ticket4 = ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓4", status = TicketStatus.IN_PROGRESS))
        Thread.sleep(10)
        val ticket5 = ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓5", status = TicketStatus.TODO))
        Thread.sleep(10)
        val ticket6 = ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓6", status = TicketStatus.DONE))
        Thread.sleep(10)
        val ticket7 = ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓7", status = TicketStatus.REVIEW))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.findTop5ByProjectIdAndStatusNotOrderByUpdatedAtDesc(
            project.id!!,
            TicketStatus.DONE
        )

        // then
        assertEquals(5, result.size)

        // updatedAt 내림차순으로 정렬되어야 함 (최근 것부터)
        assertEquals("티켓7", result[0].title) // 가장 최근
        assertEquals("티켓5", result[1].title)
        assertEquals("티켓4", result[2].title)
        assertEquals("티켓2", result[3].title)
        assertEquals("티켓1", result[4].title)

        // DONE 상태는 제외되어야 함
        result.forEach { ticket ->
            assertNotEquals(TicketStatus.DONE, ticket.status)
        }
    }

    @Test
    @DisplayName("findTop5ByProjectIdAndStatusNotOrderByUpdatedAtDesc - 5개 미만일 때")
    fun `findTop5ByProjectIdAndStatusNotOrderByUpdatedAtDesc returns less than 5 when few tickets`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓1", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓2", status = TicketStatus.BACKLOG))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓3", status = TicketStatus.DONE)) // 제외됨

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.findTop5ByProjectIdAndStatusNotOrderByUpdatedAtDesc(
            project.id!!,
            TicketStatus.DONE
        )

        // then
        assertEquals(2, result.size)
    }

    // ========================================
    // countTicketsByMilestones 테스트
    // ========================================

    @Test
    @DisplayName("countTicketsByMilestones - 마일스톤별 티켓 개수 조회")
    fun `countTicketsByMilestones returns count for each milestone`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        val milestone1Id = 1L
        val milestone2Id = 2L

        // 마일스톤 1: 총 5개, DONE 2개
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = milestone1Id, title = "M1-1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = milestone1Id, title = "M1-2", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = milestone1Id, title = "M1-3", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = milestone1Id, title = "M1-4", status = TicketStatus.IN_PROGRESS))
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = milestone1Id, title = "M1-5", status = TicketStatus.BACKLOG))

        // 마일스톤 2: 총 3개, DONE 3개
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = milestone2Id, title = "M2-1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = milestone2Id, title = "M2-2", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = milestone2Id, title = "M2-3", status = TicketStatus.DONE))

        // 마일스톤 없는 티켓 (제외되어야 함)
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = null, title = "NO-M", status = TicketStatus.TODO))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countTicketsByMilestones(project.id!!)
            .associate { it.milestoneId to (it.totalCount to it.doneCount) }

        // then
        assertEquals(2, result.size)

        // 마일스톤 1: 5개 중 2개 완료
        assertEquals(5L, result[milestone1Id]?.first)
        assertEquals(2L, result[milestone1Id]?.second)

        // 마일스톤 2: 3개 중 3개 완료
        assertEquals(3L, result[milestone2Id]?.first)
        assertEquals(3L, result[milestone2Id]?.second)
    }

    @Test
    @DisplayName("countTicketsByMilestones - 마일스톤 없으면 빈 리스트")
    fun `countTicketsByMilestones returns empty list when no milestones`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        // 마일스톤 없는 티켓만 생성
        ticketRepository.save(Ticket(projectId = project.id!!, milestoneId = null, title = "NO-M", status = TicketStatus.TODO))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countTicketsByMilestones(project.id!!)

        // then
        assertTrue(result.isEmpty())
    }

    // ========================================
    // countByProjectIdAndStatusNot 테스트
    // ========================================

    @Test
    @DisplayName("countByProjectIdAndStatusNot - DONE 제외한 티켓 개수 조회")
    fun `countByProjectIdAndStatusNot excludes done tickets`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        ticketRepository.save(Ticket(projectId = project.id!!, title = "TODO-1", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "BACKLOG-1", status = TicketStatus.BACKLOG))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "IN_PROGRESS-1", status = TicketStatus.IN_PROGRESS))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "REVIEW-1", status = TicketStatus.REVIEW))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "DONE-1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "DONE-2", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "DONE-3", status = TicketStatus.DONE))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countByProjectIdAndStatusNot(project.id!!, TicketStatus.DONE)

        // then
        assertEquals(4L, result) // TODO, BACKLOG, IN_PROGRESS, REVIEW = 4개
    }

    @Test
    @DisplayName("countByProjectIdAndStatusNot - 모두 DONE이면 0 반환")
    fun `countByProjectIdAndStatusNot returns 0 when all tickets are done`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        ticketRepository.save(Ticket(projectId = project.id!!, title = "DONE-1", status = TicketStatus.DONE))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "DONE-2", status = TicketStatus.DONE))

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.countByProjectIdAndStatusNot(project.id!!, TicketStatus.DONE)

        // then
        assertEquals(0L, result)
    }
}
