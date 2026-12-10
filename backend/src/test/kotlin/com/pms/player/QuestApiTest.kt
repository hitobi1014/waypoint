package com.pms.player

import com.jayway.jsonpath.JsonPath
import com.pms.auth.entity.User
import com.pms.auth.repository.UserRepository
import com.pms.auth.security.UserPrincipal
import com.pms.document.Document
import com.pms.document.DocumentRepository
import com.pms.player.quest.FeatureLaunch
import com.pms.player.quest.FeatureLaunchRepository
import com.pms.player.quest.Quest
import com.pms.player.quest.QuestWeek
import com.pms.project.Project
import com.pms.project.ProjectRepository
import com.pms.ticket.TicketPriority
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
import org.springframework.mock.web.MockHttpServletResponse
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
import java.nio.charset.StandardCharsets
import java.sql.Timestamp
import java.time.Instant
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/** 이번 주(12/7)는 TICKET_5, HIGH_2, ON_TIME_3 / 지난주(11/30)는 TICKET_5, DOCUMENT_1, ACTIVE_3_DAYS */
@SpringBootTest(properties = ["spring.datasource.url=jdbc:h2:mem:questdb", "spring.jpa.show-sql=false"])
@ActiveProfiles("test")
@Import(QuestApiTest.ClockOverride::class)
@DisplayName("주간 퀘스트 API 통합 테스트")
class QuestApiTest {

    @TestConfiguration
    class ClockOverride {
        @Bean
        @Primary
        fun mutableClock() = MutableClock(NOW)
    }

    @Autowired private lateinit var context: WebApplicationContext
    @Autowired private lateinit var jdbc: JdbcTemplate
    @Autowired private lateinit var clock: MutableClock
    @Autowired private lateinit var userRepository: UserRepository
    @Autowired private lateinit var expEventRepository: ExpEventRepository
    @Autowired private lateinit var projectRepository: ProjectRepository
    @Autowired private lateinit var documentRepository: DocumentRepository
    @Autowired private lateinit var featureLaunchRepository: FeatureLaunchRepository

    private lateinit var mockMvc: MockMvc
    private var me = 0L
    private var other = 0L
    private var nextSourceId = 0L

    @BeforeEach
    fun setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply<DefaultMockMvcBuilder>(springSecurity())
            .build()
        reset()
    }

    private fun reset(launchedAt: Instant? = Instant.parse("2026-01-01T00:00:00Z")) {
        listOf("exp_events", "user_quests", "user_achievements", "player_profiles", "documents", "projects", "users", "feature_launches")
            .forEach { jdbc.update("DELETE FROM $it") }
        clock.now = NOW
        me = userRepository.save(User.github(1L, "me", null, null)).id!!
        other = userRepository.save(User.github(2L, "other", null, null)).id!!
        launchedAt?.let { featureLaunchRepository.save(FeatureLaunch(FeatureLaunch.WEEKLY_QUEST, it)) }
    }

    // ---------- 조건 ----------

    @Test
    @DisplayName("모든 퀘스트는 target - 1에서는 미달성이고 target에서 달성해 EXP를 받는다")
    fun `boundaries of every quest`() {
        Quest.entries.forEach { quest ->
            reset()
            // 이 퀘스트가 나오는 주의 목요일로 이동
            val week = listOf("2026-12-07", "2026-11-30", "2026-12-14")
                .map { QuestWeek(LocalDate.parse(it)) }
                .first { quest in it.quests() }
            val monday = week.from.plus(12, ChronoUnit.HOURS)
            clock.now = monday.plus(3, ChronoUnit.DAYS)

            seed(quest, 0 until quest.target - 1, monday)
            val before = quest(quest)
            assertNull(before["completedAt"], "$quest target - 1")
            assertEquals(quest.target - 1, (before["progress"] as Map<*, *>)["current"], "$quest")

            seed(quest, quest.target - 1 until quest.target, monday)
            assertNotNull(quest(quest)["completedAt"], "$quest target")
            assertEquals(1, count("SELECT COUNT(*) FROM exp_events WHERE source_type = 'QUEST' AND title = '${quest.displayName}'"))
        }
    }

    @Test
    @DisplayName("취소분, 소급분, 다른 주, 서브태스크는 티켓 퀘스트에서 세지 않는다")
    fun `excluded events`() {
        award(revoked = true, priority = TicketPriority.HIGH, onTime = true)
        award(backfilled = true, priority = TicketPriority.HIGH, onTime = true)
        award(awardedAt = Instant.parse("2026-12-06T14:59:59Z"), priority = TicketPriority.HIGH) // 서울 12/6(일)
        award(type = ExpSourceType.SUBTASK)
        award(priority = TicketPriority.MEDIUM)

        assertEquals(1, current(Quest.TICKET_5))
        assertEquals(0, current(Quest.HIGH_2))
        assertEquals(0, current(Quest.ON_TIME_3))
    }

    @Test
    @DisplayName("문서는 그 주에 만든 것만, 삭제하지 않은 것만 센다")
    fun `document quest`() {
        val project = projectRepository.save(Project(name = "p")).id!!
        document(project, Instant.parse("2026-11-20T03:00:00Z")) // 두 주 전
        val deleted = document(project, Instant.parse("2026-12-01T03:00:00Z"))
        jdbc.update("UPDATE documents SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?", deleted)

        quests()
        assertEquals(0, count("SELECT COUNT(*) FROM user_quests"))

        document(project, Instant.parse("2026-12-01T03:00:00Z")) // 지난주
        quests()
        assertEquals(1, count("SELECT COUNT(*) FROM user_quests WHERE code = 'DOCUMENT_1'"))
    }

    // ---------- 판정하는 주 ----------

    @Test
    @DisplayName("지난주에 채운 퀘스트는 이번 주에 조회해도 지급하고, 두 주 전은 지급하지 않는다")
    fun `previous week is judged`() {
        repeat(5) { award(awardedAt = LAST_WEEK) }
        repeat(5) { award(awardedAt = LAST_WEEK.minus(7, ChronoUnit.DAYS)) }

        val body = stats()

        assertEquals(listOf("티켓 5개 완료"), JsonPath.read<List<String>>(body, "$.data.unseenQuests[*].name"))
        assertEquals(listOf("2026-11-30"), jdbc.queryForList("SELECT week_start FROM user_quests", String::class.java))
    }

    @Test
    @DisplayName("출시한 주보다 앞선 주는 지급하지 않고, 출시한 주는 이미 한 완료도 센다")
    fun `launch week`() {
        reset(launchedAt = Instant.parse("2026-12-09T03:00:00Z")) // 이번 주 수요일 출시
        repeat(5) { award(awardedAt = LAST_WEEK) }
        repeat(5) { award(awardedAt = Instant.parse("2026-12-07T03:00:00Z")) } // 출시 전인 월요일

        stats()

        assertEquals(listOf("2026-12-07"), jdbc.queryForList("SELECT week_start FROM user_quests", String::class.java))
    }

    @Test
    @DisplayName("출시 기록이 없으면 진행률만 보여주고 지급하지 않는다")
    fun `no launch record`() {
        reset(launchedAt = null)
        repeat(5) { award() }

        val ticket = quest(Quest.TICKET_5)

        assertEquals(mapOf("current" to 5, "target" to 5), ticket["progress"])
        assertNull(ticket["completedAt"])
        assertEquals(0, count("SELECT COUNT(*) FROM user_quests"))
    }

    // ---------- 유지, 중복, 동시성 ----------

    @Test
    @DisplayName("달성 후 완료를 취소해도 유지하고 다시 지급하지 않는다")
    fun `completed stays`() {
        repeat(5) { award() }
        stats()
        stats()

        jdbc.update("UPDATE exp_events SET revoked_at = CURRENT_TIMESTAMP WHERE source_type = 'TICKET'")

        val ticket = quest(Quest.TICKET_5)
        assertNotNull(ticket["completedAt"])
        assertEquals(mapOf("current" to 5, "target" to 5), ticket["progress"])
        assertEquals(1, count("SELECT COUNT(*) FROM user_quests"))
        assertEquals(1, count("SELECT COUNT(*) FROM exp_events WHERE source_type = 'QUEST'"))
    }

    @Test
    @DisplayName("동시에 조회해도 모두 성공하고 한 번만 지급한다")
    fun `concurrent judgement`() {
        repeat(5) { award() }
        val start = CountDownLatch(1)
        val pool = Executors.newFixedThreadPool(8)
        val results = (1..8).map { i ->
            pool.submit<Int> {
                start.await()
                send(HttpMethod.GET, if (i % 2 == 0) "/api/player/stats" else "/api/player/quests").status
            }
        }
        start.countDown()
        val statuses = results.map { it.get(10, TimeUnit.SECONDS) }
        pool.shutdown()

        assertEquals(List(8) { 200 }, statuses)
        assertEquals(1, count("SELECT COUNT(*) FROM user_quests"))
        assertEquals(1, count("SELECT COUNT(*) FROM exp_events WHERE source_type = 'QUEST'"))
    }

    // ---------- stats, 알림 ----------

    @Test
    @DisplayName("퀘스트 EXP는 레벨업 알림에 반영되고, 완료 수·연속·업적에는 들어가지 않는다")
    fun `quest exp in stats`() {
        repeat(5) { award(amount = 12) } // 60 + 퀘스트 50 = 110 (LV2)

        val body = stats()

        assertEquals(110, read(body, "$.data.totalExp"))
        assertEquals(2, read(body, "$.data.unseenLevelUp.toLevel"))
        assertEquals(5, read(body, "$.data.completedTicketCount"))
        assertEquals(1, read(body, "$.data.longestStreak"))
        assertEquals(1, read(body, "$.data.achievementEarned")) // 첫 발걸음
        assertEquals(50, read(body, "$.data.unseenQuests[0].rewardExp"))
    }

    @Test
    @DisplayName("quests를 먼저 조회해 업적 첫 판정이 늦어져도 퀘스트의 레벨업 알림은 남는다")
    fun `quests before first achievement judgement`() {
        repeat(5) { award(amount = 12) }

        quests()

        assertEquals(2, read(stats(), "$.data.unseenLevelUp.toLevel"))
    }

    @Test
    @DisplayName("ack는 내 기록만 확인하고, 남의 id와 빈 배열도 204다")
    fun `acknowledge quests`() {
        repeat(5) { award() }
        repeat(5) { award(userId = other) }
        val mine = read(stats(), "$.data.unseenQuests[0].id")
        val theirs = read(stats(other), "$.data.unseenQuests[0].id")

        assertEquals(204, ack("""{"ids":[]}""").status)
        assertEquals(204, ack("""{"ids":[$theirs,999999]}""").status)
        assertEquals(1, unseen(stats()).size)
        assertEquals(204, ack("""{"ids":[$mine]}""").status)
        assertEquals(204, ack("""{"ids":[$mine]}""").status)

        assertEquals(0, unseen(stats()).size)
        assertEquals(1, unseen(stats(other)).size)
        assertEquals(400, ack("{}").status)
    }

    // ---------- 조회 ----------

    @Test
    @DisplayName("이번 주 퀘스트는 월~일 날짜와 고정 퀘스트가 먼저인 3개다")
    fun `current quests`() {
        val body = quests()

        assertEquals("2026-12-07", JsonPath.read<String>(body, "$.data.weekStart"))
        assertEquals("2026-12-13", JsonPath.read<String>(body, "$.data.weekEnd"))
        assertEquals(listOf("TICKET_5", "HIGH_2", "ON_TIME_3"), JsonPath.read<List<String>>(body, "$.data.quests[*].code"))
        assertEquals(null, JsonPath.read<Any?>(body, "$.data.quests[0].completedAt"))
    }

    @Test
    @DisplayName("주간 기록은 최신 주부터 빈 주를 0으로 채우고, 퀘스트 EXP는 그 퀘스트의 주에 더한다")
    fun `weekly records`() {
        repeat(5) { award(amount = 10, awardedAt = LAST_WEEK) }
        award(amount = 6, type = ExpSourceType.SUBTASK)
        award(amount = 100, type = ExpSourceType.ACHIEVEMENT)
        award(amount = 70, backfilled = true)
        award(amount = 70, revoked = true)
        stats() // 지난주 TICKET_5를 이번 주에 지급 (업적 EXP는 첫 판정이라 소급 표시)

        val body = get("/api/player/weekly")
        val records = JsonPath.read<List<Map<String, Any>>>(body, "$.data")

        assertEquals(listOf("2026-12-07", "2026-11-30", "2026-11-23", "2026-11-16"), records.map { it["weekStart"] })
        assertEquals(listOf(106, 100, 0, 0), records.map { it["earnedExp"] }) // 지난주 50 + 퀘스트 50
        assertEquals(listOf(0, 5, 0, 0), records.map { it["completedTicketCount"] })
        assertEquals(listOf(1, 1, 0, 0), records.map { it["activeDays"] })
        assertEquals(listOf(0, 1, 0, 0), records.map { it["completedQuestCount"] })
        // 범위 밖 주의 퀘스트 EXP가 이번 주로 넘어오지 않는다
        assertEquals(106, read(get("/api/player/weekly?weeks=1"), "$.data[0].earnedExp"))
        assertEquals(12, JsonPath.read<List<Any>>(get("/api/player/weekly?weeks=12"), "$.data").size)
    }

    @Test
    @DisplayName("weeks 범위를 벗어나면 400")
    fun `weekly validation`() {
        listOf(0, 13).forEach {
            val response = send(HttpMethod.GET, "/api/player/weekly?weeks=$it")
            assertEquals(400, response.status)
            assertEquals("INVALID_INPUT", JsonPath.read<String>(response.body(), "$.error.code"))
        }
    }

    @Test
    @DisplayName("다른 계정의 완료는 내 퀘스트와 주간 기록에 없다")
    fun `accounts are separated`() {
        repeat(5) { award(userId = other) }
        stats(other)

        assertEquals(0, current(Quest.TICKET_5))
        assertEquals(0, unseen(stats()).size)
        assertEquals(0, read(get("/api/player/weekly"), "$.data[0].earnedExp"))
        assertEquals(0, read(get("/api/player/weekly"), "$.data[0].completedQuestCount"))
    }

    // ---------- 도우미 ----------

    /** 퀘스트별로 [range]번째 기록을 만든다 */
    private fun seed(quest: Quest, range: IntRange, monday: Instant) = range.forEach {
        when (quest) {
            Quest.TICKET_5 -> award(awardedAt = monday)
            Quest.ACTIVE_3_DAYS -> award(awardedAt = monday.plus(it.toLong(), ChronoUnit.DAYS))
            Quest.HIGH_2 -> award(awardedAt = monday, priority = if (it == 0) TicketPriority.HIGH else TicketPriority.URGENT)
            Quest.ON_TIME_3 -> award(awardedAt = monday, onTime = true)
            Quest.SUBTASK_5 -> award(awardedAt = monday, type = ExpSourceType.SUBTASK)
            Quest.DOCUMENT_1 -> document(projectRepository.save(Project(name = "p")).id!!, monday)
        }
    }

    private fun award(
        amount: Int = 1,
        type: ExpSourceType = ExpSourceType.TICKET,
        awardedAt: Instant = NOW.minusSeconds(60),
        backfilled: Boolean = false,
        priority: TicketPriority? = null,
        onTime: Boolean = false,
        revoked: Boolean = false,
        userId: Long = me,
    ) {
        val event = ExpEvent(
            userId, type, 1000 + ++nextSourceId, "대상", amount, awardedAt, backfilled, priority, onTime,
        )
        if (revoked) event.revoke(NOW)
        expEventRepository.save(event)
    }

    /** created_at은 Auditing이 실제 시각으로 채우므로 직접 바꾼다 */
    private fun document(projectId: Long, createdAt: Instant): Long {
        val id = documentRepository.save(Document(projectId = projectId, title = "t", content = "c")).id!!
        jdbc.update("UPDATE documents SET created_at = ? WHERE id = ?", Timestamp.from(createdAt), id)
        return id
    }

    private fun send(method: HttpMethod, path: String, body: String? = null, userId: Long = me) =
        mockMvc.perform(
            request(method, path)
                .with(authentication(UserPrincipal(userId).let { UsernamePasswordAuthenticationToken(it, null, it.authorities) }))
                .with(csrf())
                .apply { if (body != null) contentType(MediaType.APPLICATION_JSON).content(body) }
        ).andReturn().response

    private fun MockHttpServletResponse.body() = getContentAsString(StandardCharsets.UTF_8)

    private fun get(path: String, userId: Long = me): String {
        val response = send(HttpMethod.GET, path, userId = userId)
        assertEquals(200, response.status, response.body())
        return response.body()
    }

    private fun stats(userId: Long = me) = get("/api/player/stats", userId)

    private fun quests() = get("/api/player/quests")

    private fun quest(quest: Quest) =
        JsonPath.read<List<Map<String, Any?>>>(quests(), "$.data.quests").single { it["code"] == quest.name }

    private fun current(quest: Quest) = (quest(quest)["progress"] as Map<*, *>)["current"]

    private fun unseen(body: String) = JsonPath.read<List<Any>>(body, "$.data.unseenQuests")

    private fun ack(body: String) = send(HttpMethod.POST, "/api/player/quests/ack", body)

    private fun read(body: String, path: String): Int = JsonPath.read(body, path)

    private fun count(sql: String) = jdbc.queryForObject(sql, Int::class.java)

    companion object {
        /** 서울 2026-12-10(목) 12:00 */
        val NOW: Instant = Instant.parse("2026-12-10T03:00:00Z")

        /** 서울 12/2(수) 12:00 */
        private val LAST_WEEK = Instant.parse("2026-12-02T03:00:00Z")
    }
}
