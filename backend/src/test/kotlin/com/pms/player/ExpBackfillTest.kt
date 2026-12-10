package com.pms.player

import com.pms.auth.entity.User
import com.pms.auth.repository.UserRepository
import com.pms.project.Project
import com.pms.project.ProjectRepository
import com.pms.ticket.Ticket
import com.pms.ticket.TicketPriority
import com.pms.ticket.TicketRepository
import com.pms.ticket.TicketService
import com.pms.ticket.TicketStatus
import com.pms.ticket.dto.UpdateTicketStatusRequest
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.core.io.ClassPathResource
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator
import org.springframework.test.context.ActiveProfiles
import java.time.Instant
import javax.sql.DataSource

/** 테스트는 Flyway를 끄고 돌리므로, 소급 마이그레이션 파일을 직접 실행해 검증한다 */
@SpringBootTest(properties = ["spring.datasource.url=jdbc:h2:mem:backfilldb", "spring.jpa.show-sql=false"])
@ActiveProfiles("test")
@DisplayName("EXP 소급 마이그레이션 테스트")
class ExpBackfillTest {

    @Autowired private lateinit var dataSource: DataSource
    @Autowired private lateinit var jdbc: JdbcTemplate
    @Autowired private lateinit var userRepository: UserRepository
    @Autowired private lateinit var projectRepository: ProjectRepository
    @Autowired private lateinit var ticketRepository: TicketRepository
    @Autowired private lateinit var ticketService: TicketService
    @Autowired private lateinit var expEventRepository: ExpEventRepository
    @Autowired private lateinit var playerService: PlayerService

    private var projectId = 0L

    @BeforeEach
    fun setUp() {
        listOf("exp_events", "user_achievements", "player_profiles", "tickets", "projects", "users").forEach { jdbc.update("DELETE FROM $it") }
        projectId = projectRepository.save(Project(name = "프로젝트")).id!!
    }

    private fun backfill() =
        ResourceDatabasePopulator(ClassPathResource("db/migration/V12__backfill_exp_events.sql"))
            .apply { setSqlScriptEncoding("UTF-8") }
            .execute(dataSource)

    private fun ticket(
        title: String,
        status: TicketStatus = TicketStatus.DONE,
        priority: TicketPriority = TicketPriority.MEDIUM,
        parent: Long? = null,
        project: Long = projectId,
    ) = ticketRepository.save(
        Ticket(projectId = project, title = title, status = status, priority = priority, parentTicketId = parent)
    ).id!!

    private fun githubUser(githubId: Long) = userRepository.save(User.github(githubId, "u$githubId", null, null)).id!!

    @Test
    @DisplayName("DONE 티켓·서브태스크에 첫 GitHub 계정의 기본 EXP를 주고, 삭제된 프로젝트와 미완료는 뺀다")
    fun `targets and amounts`() {
        userRepository.save(User.test("tester", "hash")) // ID가 더 작아도 GitHub 계정이 우선
        val owner = githubUser(1L)
        githubUser(2L)
        val urgent = ticket("긴급", priority = TicketPriority.URGENT)
        val low = ticket("낮음", priority = TicketPriority.LOW)
        val parent = ticket("미완료", status = TicketStatus.IN_PROGRESS)
        val sub = ticket("서브", priority = TicketPriority.URGENT, parent = parent)
        val deletedProject = projectRepository.save(Project(name = "삭제"))
        ticket("삭제된 프로젝트", project = deletedProject.id!!)
        jdbc.update("UPDATE projects SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?", deletedProject.id)

        backfill()

        val events = expEventRepository.findAll()
        assertEquals(mapOf(urgent to 50, low to 10, sub to 5), events.associate { it.sourceId to it.amount })
        assertEquals(ExpSourceType.SUBTASK, events.single { it.sourceId == sub }.sourceType)
        assertTrue(events.all { it.backfilled && it.userId == owner && it.revokedAt == null })
    }

    @Test
    @DisplayName("누적과 완료 수에는 넣고 연속·잔디·최근 이력에는 빼며, 레벨업 알림이 없다")
    fun `stats after backfill`() {
        val owner = githubUser(1L)
        repeat(5) { ticket("t$it", priority = TicketPriority.URGENT) } // 250 = LV3 경계

        backfill()

        val stats = playerService.getStats(owner)
        assertEquals(250, stats.totalExp)
        assertEquals(3, stats.level)
        assertEquals(5, stats.completedTicketCount)
        assertEquals(0, stats.currentStreak)
        assertEquals(0, stats.longestStreak)
        assertNull(stats.unseenLevelUp)
        assertTrue(playerService.getActivity(owner, 53).isEmpty())
        assertTrue(playerService.getExpEvents(owner, 50).isEmpty())
    }

    @Test
    @DisplayName("두 번 실행해도 중복이 없다")
    fun `idempotent`() {
        githubUser(1L)
        ticket("완료")

        backfill()
        backfill()

        assertEquals(1, expEventRepository.count())
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM player_profiles", Int::class.java))
    }

    @Test
    @DisplayName("소급한 티켓을 껐다 켜도 소급분으로 남아 연속 일수에 들어가지 않는다")
    fun `restored backfill stays backfilled`() {
        val owner = githubUser(1L)
        val id = ticket("완료")
        backfill()

        ticketService.updateTicketStatus(id, UpdateTicketStatusRequest(TicketStatus.TODO), owner)
        ticketService.updateTicketStatus(id, UpdateTicketStatusRequest(TicketStatus.DONE), owner)

        val stats = playerService.getStats(owner)
        assertEquals(20, stats.totalExp)
        assertEquals(0, stats.currentStreak)
        assertEquals(1, expEventRepository.count())
    }

    @Test
    @DisplayName("V14는 기존 이력의 우선순위와 기한 내 여부를 지급액에서 채운다")
    fun `fill details from amount`() {
        val owner = githubUser(1L)
        var sourceId = 0L
        fun old(type: ExpSourceType, amount: Int, backfilled: Boolean = false) = expEventRepository.save(
            ExpEvent(owner, type, ++sourceId, "t", amount, Instant.parse("2026-12-01T00:00:00Z"), backfilled)
        ).id!!
        val tickets = listOf(10, 12, 20, 24, 30, 36, 50, 60).map { old(ExpSourceType.TICKET, it) }
        val subtask = old(ExpSourceType.SUBTASK, 5)
        val onTimeSubtask = old(ExpSourceType.SUBTASK, 6)
        val backfilled = old(ExpSourceType.TICKET, 50, backfilled = true)
        val milestone = old(ExpSourceType.MILESTONE, 50)

        ResourceDatabasePopulator(ClassPathResource("db/migration/V14__fill_exp_event_details.sql"))
            .apply { setSqlScriptEncoding("UTF-8") }
            .execute(dataSource)

        val events = expEventRepository.findAll().associateBy { it.id!! }
        val priorities = TicketPriority.entries.flatMap { listOf(it, it) }
        assertEquals(priorities, tickets.map { events.getValue(it).priority })
        assertEquals(List(8) { it % 2 == 1 }, tickets.map { events.getValue(it).onTime })
        assertEquals(listOf(false, true), listOf(subtask, onTimeSubtask).map { events.getValue(it).onTime })
        assertNull(events.getValue(onTimeSubtask).priority)
        assertEquals(TicketPriority.URGENT, events.getValue(backfilled).priority)
        assertEquals(false, events.getValue(backfilled).onTime)
        assertNull(events.getValue(milestone).priority)
    }

    @Test
    @DisplayName("계정이 없으면 아무것도 지급하지 않는다")
    fun `no users`() {
        ticket("완료")

        backfill()

        assertEquals(0, expEventRepository.count())
    }
}
