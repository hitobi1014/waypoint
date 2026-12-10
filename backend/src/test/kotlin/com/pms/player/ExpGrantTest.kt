package com.pms.player

import com.jayway.jsonpath.JsonPath
import com.pms.auth.security.UserPrincipal
import com.pms.milestone.Milestone
import com.pms.milestone.MilestoneRepository
import com.pms.milestone.MilestoneService
import com.pms.milestone.MilestoneStatus
import com.pms.milestone.dto.UpdateMilestoneRequest
import com.pms.project.Project
import com.pms.project.ProjectRepository
import com.pms.ticket.TicketPriority
import com.pms.ticket.TicketService
import com.pms.ticket.TicketStatus
import com.pms.ticket.dto.UpdateTicketStatusRequest
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.TestConfiguration
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Import
import org.springframework.context.annotation.Primary
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request
import org.springframework.test.web.servlet.setup.DefaultMockMvcBuilder
import org.springframework.test.web.servlet.setup.MockMvcBuilders
import org.springframework.web.context.WebApplicationContext
import java.time.Clock
import java.time.Instant
import java.time.ZoneId
import java.time.ZoneOffset
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/** 테스트에서 "지금"을 옮길 수 있는 시계 */
class MutableClock(var now: Instant) : Clock() {
    override fun instant(): Instant = now
    override fun getZone(): ZoneId = ZoneOffset.UTC
    override fun withZone(zone: ZoneId): Clock = this
}

/**
 * HTTP → Service → H2까지 실제 커밋으로 검증한다 (동시 요청은 테스트 트랜잭션 안에서 재현할 수 없다).
 */
@SpringBootTest(properties = ["spring.datasource.url=jdbc:h2:mem:expgrantdb", "spring.jpa.show-sql=false"])
@ActiveProfiles("test")
@Import(ExpGrantTest.ClockOverride::class)
@DisplayName("EXP 지급·회수 통합 테스트")
class ExpGrantTest {

    @TestConfiguration
    class ClockOverride {
        @Bean
        @Primary
        fun mutableClock() = MutableClock(START)
    }

    @Autowired private lateinit var context: WebApplicationContext
    @Autowired private lateinit var jdbc: JdbcTemplate
    @Autowired private lateinit var clock: MutableClock
    @Autowired private lateinit var projectRepository: ProjectRepository
    @Autowired private lateinit var expEventRepository: ExpEventRepository
    @Autowired private lateinit var ticketService: TicketService
    @Autowired private lateinit var milestoneRepository: MilestoneRepository
    @Autowired private lateinit var milestoneService: MilestoneService

    private lateinit var mockMvc: MockMvc
    private var projectId = 0L

    @BeforeEach
    fun setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply<DefaultMockMvcBuilder>(springSecurity())
            .build()
        listOf("exp_events", "tickets", "milestones", "projects").forEach { jdbc.update("DELETE FROM $it") }
        clock.now = START
        projectId = projectRepository.save(Project(name = "프로젝트")).id!!
    }

    // ---------- DONE이 되는 모든 경로 ----------

    @Test
    @DisplayName("DONE으로 생성, 상태 변경, 티켓 수정, 서브태스크의 모든 경로에서 요청한 계정에 지급한다")
    fun `every done path grants`() {
        val createdDone = create("생성", status = "DONE", priority = "URGENT")
        val byStatus = create("상태 변경", priority = "LOW").also { changeStatus(it, "DONE") }
        val byUpdate = create("수정").also { update(it, "수정", status = "DONE") }
        val subCreatedDone = create("서브 생성", status = "DONE", parent = byStatus)
        val subByStatus = create("서브 체크", parent = byStatus).also { changeStatus(it, "DONE") }

        assertEquals(50, event(createdDone)!!.amount)
        assertEquals(10, event(byStatus)!!.amount)
        assertEquals(20, event(byUpdate)!!.amount)
        assertEquals(5, event(subCreatedDone, ExpSourceType.SUBTASK)!!.amount)
        assertEquals(5, event(subByStatus, ExpSourceType.SUBTASK)!!.amount)
        assertEquals(setOf(USER), expEventRepository.findAll().map { it.userId }.toSet())
    }

    @Test
    @DisplayName("DONE이 아닌 생성과 상태 변경은 이력을 만들지 않는다")
    fun `no event for other statuses`() {
        val id = create("할 일", status = "TODO")
        changeStatus(id, "IN_PROGRESS")

        assertEquals(0, expEventRepository.count())
    }

    @Test
    @DisplayName("수정 요청에서 완료와 함께 바꾼 제목·우선순위·마감일로 지급한다")
    fun `grant uses values from the same request`() {
        val id = create("옛 제목", priority = "LOW")

        update(id, "새 제목", status = "DONE", priority = "URGENT", dueDate = "2026-12-10")

        val event = event(id)!!
        assertEquals("새 제목", event.title)
        assertEquals(60, event.amount)
        assertEquals(TicketPriority.URGENT, event.priority)
        assertEquals(true, event.onTime)
    }

    @Test
    @DisplayName("마감일 다음 날 서울 0시에 완료하면 보너스가 없다")
    fun `no bonus after seoul midnight`() {
        clock.now = Instant.parse("2026-12-10T15:00:00Z") // 서울 12/11 00:00

        val id = create("늦음", status = "DONE", dueDate = "2026-12-10")

        assertEquals(20, event(id)!!.amount)
    }

    // ---------- 멱등성, 회수, 되살리기 ----------

    @Test
    @DisplayName("이미 DONE인 티켓을 다시 DONE으로 저장해도 변화가 없다")
    fun `done to done changes nothing`() {
        val id = create("완료", status = "DONE")
        val before = event(id)!!
        clock.now = START.plusSeconds(3600)

        changeStatus(id, "DONE")
        update(id, "바뀐 제목", status = "DONE", priority = "URGENT")

        val after = event(id)!!
        assertEquals(before.id, after.id)
        assertEquals(20, after.amount)
        assertEquals("완료", after.title)
        assertEquals(START, after.awardedAt)
        assertNull(after.revokedAt)
    }

    @Test
    @DisplayName("DONE에서 벗어나면 회수하고, 다시 완료하면 금액·시각·계정을 유지한 채 되살린다")
    fun `revoke and restore`() {
        val id = create("완료", status = "DONE", priority = "LOW")
        val original = event(id)!!

        clock.now = START.plusSeconds(60)
        changeStatus(id, "TODO")
        assertEquals(START.plusSeconds(60), event(id)!!.revokedAt)
        // 회수한 뒤 DONE이 아닌 상태 사이를 옮겨도 최초 회수 시각을 유지한다
        clock.now = START.plusSeconds(120)
        changeStatus(id, "IN_PROGRESS")
        assertEquals(START.plusSeconds(60), event(id)!!.revokedAt)

        clock.now = START.plusSeconds(86_400)
        update(id, "다시", status = "DONE", priority = "URGENT", userId = OTHER_USER)

        val restored = event(id)!!
        assertEquals(1, expEventRepository.count())
        assertEquals(original.id, restored.id)
        assertEquals(10, restored.amount)
        assertEquals(START, restored.awardedAt)
        assertEquals(USER, restored.userId)
        assertNull(restored.revokedAt)
    }

    @Test
    @DisplayName("티켓을 삭제해도 서브태스크까지 이력이 남는다")
    fun `delete keeps events`() {
        val parent = create("부모", status = "DONE")
        val sub = create("자식", status = "DONE", parent = parent)

        assertEquals(204, send(HttpMethod.DELETE, "/api/tickets/$parent").status)

        assertNotNull(event(parent))
        assertNotNull(event(sub, ExpSourceType.SUBTASK))
    }

    // ---------- 동시 요청 ----------

    @Test
    @DisplayName("같은 티켓을 동시에 완료해도 예외 없이 이력은 1건이다")
    fun `concurrent completion grants once`() {
        repeat(5) {
            val id = create("동시 $it")
            val failures = runConcurrently {
                ticketService.updateTicketStatus(id, UpdateTicketStatusRequest(TicketStatus.DONE), USER)
            }

            assertEquals(emptyList<Throwable>(), failures)
            assertNull(event(id)!!.revokedAt)
        }
        assertEquals(5, expEventRepository.count())
    }

    // ---------- 마일스톤 ----------

    @Test
    @DisplayName("완료 티켓이 있는 마일스톤을 DONE으로 바꾸면 새 제목으로 50을 지급한다")
    fun `milestone grant`() {
        val milestone = milestone("옛 이름")
        create("완료", status = "DONE", milestoneId = milestone)

        updateMilestone(milestone, "MVP", "DONE")

        val event = milestoneEvent(milestone)!!
        assertEquals(50, event.amount)
        assertEquals("MVP", event.title)
        assertEquals(USER, event.userId)
    }

    @Test
    @DisplayName("완료 티켓이 없으면 지급하지 않는다 (미완료 티켓과 완료한 서브태스크만 있는 경우 포함)")
    fun `no grant without done ticket`() {
        val milestone = milestone("빈")
        val open = create("미완료", milestoneId = milestone)
        create("서브만 완료", status = "DONE", parent = open, milestoneId = milestone)

        updateMilestone(milestone, "빈", "DONE")

        assertNull(milestoneEvent(milestone))
    }

    @Test
    @DisplayName("DONE에서 벗어나면 회수하고, 완료 티켓이 있어야 되살린다")
    fun `milestone revoke and restore`() {
        val milestone = milestone("MVP")
        val ticket = create("완료", status = "DONE", milestoneId = milestone)
        updateMilestone(milestone, "MVP", "DONE")
        updateMilestone(milestone, "MVP", "IN_PROGRESS")
        assertNotNull(milestoneEvent(milestone)!!.revokedAt)

        changeStatus(ticket, "TODO")
        updateMilestone(milestone, "MVP", "DONE")
        assertNotNull(milestoneEvent(milestone)!!.revokedAt)

        updateMilestone(milestone, "MVP", "PLANNED")
        changeStatus(ticket, "DONE")
        clock.now = START.plusSeconds(86_400)
        updateMilestone(milestone, "MVP", "DONE")

        val restored = milestoneEvent(milestone)!!
        assertNull(restored.revokedAt)
        assertEquals(START, restored.awardedAt)
    }

    @Test
    @DisplayName("마일스톤과 프로젝트를 삭제해도 이력이 남는다")
    fun `milestone and project delete keep events`() {
        val milestone = milestone("MVP")
        create("완료", status = "DONE", milestoneId = milestone)
        updateMilestone(milestone, "MVP", "DONE")

        milestoneService.deleteMilestone(milestone)
        assertEquals(204, send(HttpMethod.DELETE, "/api/projects/$projectId").status)

        assertNull(milestoneEvent(milestone)!!.revokedAt)
        assertEquals(2, expEventRepository.count())
    }

    @Test
    @DisplayName("같은 마일스톤을 동시에 완료해도 예외 없이 이력은 1건이다")
    fun `concurrent milestone completion grants once`() {
        repeat(5) {
            val milestone = milestone("동시 $it")
            create("완료 $it", status = "DONE", milestoneId = milestone)
            val request = UpdateMilestoneRequest("동시 $it", null, null, null, MilestoneStatus.DONE)

            val failures = runConcurrently { milestoneService.updateMilestone(milestone, request, USER) }

            assertEquals(emptyList<Throwable>(), failures)
            assertNotNull(milestoneEvent(milestone))
        }
    }

    // ---------- 도우미 ----------

    private fun milestone(title: String) = milestoneRepository.save(Milestone(projectId = projectId, title = title)).id!!

    private fun milestoneEvent(id: Long) = expEventRepository.findBySourceTypeAndSourceId(ExpSourceType.MILESTONE, id)

    private fun updateMilestone(id: Long, title: String, status: String) {
        val response = send(HttpMethod.PATCH, "/api/milestones/$id", """{"title":"$title","status":"$status"}""")
        assertEquals(200, response.status, response.contentAsString)
    }

    /** 여러 스레드에서 동시에 실행하고 발생한 예외를 모은다 */
    private fun runConcurrently(action: () -> Unit): List<Throwable> {
        val start = CountDownLatch(1)
        val pool = Executors.newFixedThreadPool(THREADS)
        val results = (1..THREADS).map {
            pool.submit<Result<Unit>> {
                start.await()
                runCatching(action)
            }
        }
        start.countDown()
        val failures = results.mapNotNull { it.get(10, TimeUnit.SECONDS).exceptionOrNull() }
        pool.shutdown()
        return failures
    }

    private fun event(ticketId: Long, type: ExpSourceType = ExpSourceType.TICKET) =
        expEventRepository.findBySourceTypeAndSourceId(type, ticketId)

    private fun create(
        title: String,
        status: String = "TODO",
        priority: String = "MEDIUM",
        dueDate: String? = null,
        parent: Long? = null,
        milestoneId: Long? = null,
    ): Long {
        val due = dueDate?.let { "\"$it\"" }
        val response = send(
            HttpMethod.POST,
            "/api/tickets",
            """{"projectId":$projectId,"title":"$title","status":"$status","priority":"$priority","dueDate":$due,"parentTicketId":$parent,"milestoneId":$milestoneId}""",
        )
        assertEquals(201, response.status, response.contentAsString)
        return JsonPath.read<Number>(response.contentAsString, "$.data.id").toLong()
    }

    private fun changeStatus(id: Long, status: String) {
        assertEquals(204, send(HttpMethod.PATCH, "/api/tickets/$id/status", """{"status":"$status"}""").status)
    }

    private fun update(
        id: Long,
        title: String,
        status: String,
        priority: String = "MEDIUM",
        dueDate: String? = null,
        userId: Long = USER,
    ) {
        val due = dueDate?.let { "\"$it\"" }
        val body = """{"title":"$title","status":"$status","priority":"$priority","dueDate":$due}"""
        assertEquals(200, send(HttpMethod.PATCH, "/api/tickets/$id", body, userId).status)
    }

    private fun send(method: HttpMethod, path: String, body: String? = null, userId: Long = USER) =
        mockMvc.perform(
            request(method, path)
                .with(authentication(UserPrincipal(userId).let { UsernamePasswordAuthenticationToken(it, null, it.authorities) }))
                .with(csrf())
                .apply { if (body != null) contentType(MediaType.APPLICATION_JSON).content(body) }
        ).andReturn().response

    companion object {
        private const val USER = 1L
        private const val OTHER_USER = 2L
        private const val THREADS = 8

        /** 서울 2026-12-10 12:00 */
        val START: Instant = Instant.parse("2026-12-10T03:00:00Z")
    }
}
