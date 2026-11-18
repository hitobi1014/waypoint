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
    // findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc 테스트
    // ========================================

    @Test
    @DisplayName("findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc - DONE 제외 최근 5개 조회")
    fun `findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc returns recent active tickets`() {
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
        val result = ticketRepository.findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc(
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
    @DisplayName("findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc - 5개 미만일 때")
    fun `findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc returns less than 5 when few tickets`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))

        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓1", status = TicketStatus.TODO))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓2", status = TicketStatus.BACKLOG))
        ticketRepository.save(Ticket(projectId = project.id!!, title = "티켓3", status = TicketStatus.DONE)) // 제외됨

        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc(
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

    // ========================================
    // 티켓 목록 조회 테스트
    // ========================================

    @Test
    @DisplayName("findAllInActiveProjects - 삭제된 프로젝트의 티켓은 제외")
    fun `findAllInActiveProjects excludes tickets of deleted projects`() {
        // given
        val alive = projectRepository.save(Project(name = "살아있는 프로젝트"))
        val deleted = projectRepository.save(Project(name = "삭제될 프로젝트"))
        ticketRepository.save(Ticket(projectId = alive.id!!, title = "살아있는 티켓"))
        ticketRepository.save(Ticket(projectId = deleted.id!!, title = "고아 티켓"))
        entityManager.flush()
        projectRepository.delete(deleted) // soft delete (티켓은 그대로 남음)
        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.findAllInActiveProjects()

        // then
        assertEquals(listOf("살아있는 티켓"), result.map { it.title })
    }

    @Test
    @DisplayName("findAllInActiveProjects - soft delete된 티켓은 제외하고 프로젝트 > 상태 > position 순으로 정렬")
    fun `findAllInActiveProjects excludes deleted tickets and sorts`() {
        // given
        val p1 = projectRepository.save(Project(name = "프로젝트 1"))
        val p2 = projectRepository.save(Project(name = "프로젝트 2"))
        ticketRepository.save(Ticket(projectId = p2.id!!, title = "p2-0", position = 0))
        ticketRepository.save(Ticket(projectId = p1.id!!, title = "p1-DONE-0", status = TicketStatus.DONE, position = 0))
        ticketRepository.save(Ticket(projectId = p1.id!!, title = "p1-BACKLOG-1", status = TicketStatus.BACKLOG, position = 1))
        ticketRepository.save(Ticket(projectId = p1.id!!, title = "p1-BACKLOG-0", status = TicketStatus.BACKLOG, position = 0))
        val removed = ticketRepository.save(Ticket(projectId = p1.id!!, title = "삭제된 티켓", status = TicketStatus.BACKLOG, position = 2))
        entityManager.flush()
        ticketRepository.delete(removed)
        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.findAllInActiveProjects()

        // then
        assertEquals(listOf("p1-BACKLOG-0", "p1-BACKLOG-1", "p1-DONE-0", "p2-0"), result.map { it.title })
    }

    @Test
    @DisplayName("findByProjectIdOrderByStatusAscPositionAscIdAsc - 해당 프로젝트 티켓만 상태 > position 순으로 조회")
    fun `findByProjectId returns only that project sorted`() {
        // given
        val p1 = projectRepository.save(Project(name = "프로젝트 1"))
        val p2 = projectRepository.save(Project(name = "프로젝트 2"))
        ticketRepository.save(Ticket(projectId = p1.id!!, title = "b-1", status = TicketStatus.BACKLOG, position = 1))
        ticketRepository.save(Ticket(projectId = p1.id!!, title = "b-0", status = TicketStatus.BACKLOG, position = 0))
        ticketRepository.save(Ticket(projectId = p2.id!!, title = "다른 프로젝트", status = TicketStatus.BACKLOG, position = 0))
        entityManager.flush()
        entityManager.clear()

        // when
        val result = ticketRepository.findByProjectIdOrderByStatusAscPositionAscIdAsc(p1.id!!)

        // then
        assertEquals(listOf("b-0", "b-1"), result.map { it.title })
    }

    // ========================================
    // 서브태스크 (parent_ticket_id) 테스트
    // ========================================

    @Test
    @DisplayName("서브태스크 - 목록/프로젝트 집계/최근 티켓/position 계산에서 제외")
    fun `subtasks are excluded from top-level queries`() {
        // given - 부모 1개(BACKLOG, position 0) + 서브태스크 2개
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        val pid = project.id!!
        val parent = ticketRepository.save(Ticket(projectId = pid, title = "부모", position = 0))
        ticketRepository.save(Ticket(projectId = pid, title = "하위 1", position = 0, parentTicketId = parent.id))
        ticketRepository.save(
            Ticket(projectId = pid, title = "하위 2", status = TicketStatus.DONE, position = 5, parentTicketId = parent.id)
        )
        entityManager.flush()
        entityManager.clear()

        // then
        assertEquals(listOf("부모"), ticketRepository.findByProjectIdOrderByStatusAscPositionAscIdAsc(pid).map { it.title })
        assertEquals(listOf("부모"), ticketRepository.findAllInActiveProjects().map { it.title })
        assertEquals(1L, ticketRepository.countByProjectIdIn(listOf(pid))[0].count)
        assertEquals(0, ticketRepository.calculateProgressByProjectIds(listOf(pid))[0].progress)
        assertEquals(1L, ticketRepository.countByProjectIdGroupByStatus(pid).sumOf { it.count })
        assertEquals(
            listOf("부모"),
            ticketRepository.findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc(pid, TicketStatus.DONE)
                .map { it.title }
        )
        assertEquals(1L, ticketRepository.countByProjectIdAndStatusNot(pid, TicketStatus.TODO))
        // DONE 서브태스크(position 5)가 칸반 컬럼 position 계산에 섞이지 않는다
        assertEquals(-1, ticketRepository.findMaxPosition(pid, TicketStatus.DONE))
    }

    @Test
    @DisplayName("서브태스크 - 부모별 서브태스크 목록(position순), 최대 position, 개수 집계")
    fun `subtask queries by parent`() {
        // given
        val project = projectRepository.save(Project(name = "프로젝트 A"))
        val pid = project.id!!
        val parent = ticketRepository.save(Ticket(projectId = pid, title = "부모"))
        val other = ticketRepository.save(Ticket(projectId = pid, title = "다른 부모", position = 1))
        ticketRepository.save(Ticket(projectId = pid, title = "하위 B", position = 1, parentTicketId = parent.id))
        ticketRepository.save(
            Ticket(projectId = pid, title = "하위 A", status = TicketStatus.DONE, position = 0, parentTicketId = parent.id)
        )
        entityManager.flush()
        entityManager.clear()

        // then
        assertEquals(listOf("하위 A", "하위 B"), ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(parent.id!!).map { it.title })
        assertEquals(1, ticketRepository.findMaxSubtaskPosition(parent.id!!))
        assertEquals(-1, ticketRepository.findMaxSubtaskPosition(other.id!!))

        val counts = ticketRepository.countSubtasksByParentIds(listOf(parent.id!!, other.id!!))
        assertEquals(1, counts.size) // 서브태스크가 없는 부모는 결과에 없다
        assertEquals(2L, counts[0].totalCount)
        assertEquals(1L, counts[0].doneCount)
    }
}
