package com.pms.player

import com.jayway.jsonpath.JsonPath
import com.pms.auth.entity.User
import com.pms.auth.repository.UserRepository
import com.pms.auth.security.UserPrincipal
import com.pms.document.Document
import com.pms.document.DocumentRepository
import com.pms.player.achievement.Achievement
import com.pms.player.achievement.AchievementMetric
import com.pms.project.Project
import com.pms.project.ProjectRepository
import com.pms.project.ProjectStatus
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
import java.time.Instant
import java.time.temporal.ChronoUnit
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

@SpringBootTest(properties = ["spring.datasource.url=jdbc:h2:mem:achievementdb", "spring.jpa.show-sql=false"])
@ActiveProfiles("test")
@Import(AchievementApiTest.ClockOverride::class)
@DisplayName("업적 API 통합 테스트")
class AchievementApiTest {

    @TestConfiguration
    class ClockOverride {
        @Bean
        @Primary
        fun mutableClock() = MutableClock(NOW)
    }

    @Autowired private lateinit var context: WebApplicationContext
    @Autowired private lateinit var jdbc: JdbcTemplate
    @Autowired private lateinit var userRepository: UserRepository
    @Autowired private lateinit var expEventRepository: ExpEventRepository
    @Autowired private lateinit var projectRepository: ProjectRepository
    @Autowired private lateinit var documentRepository: DocumentRepository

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

    private fun reset() {
        listOf("exp_events", "user_achievements", "player_profiles", "documents", "projects", "users")
            .forEach { jdbc.update("DELETE FROM $it") }
        me = userRepository.save(User.github(1L, "me", null, null)).id!!
        other = userRepository.save(User.github(2L, "other", null, null)).id!!
    }

    // ---------- 조건 ----------

    @Test
    @DisplayName("모든 업적은 target - 1에서는 미획득이고 target에서 획득해 알림이 된다")
    fun `boundaries of every achievement`() {
        Achievement.entries.forEach { achievement ->
            reset()
            seed(achievement.metric, 0 until achievement.target - 1)
            assertNull(earnedAt(achievement), "$achievement target - 1")

            seed(achievement.metric, achievement.target - 1 until achievement.target)
            assertNotNull(earnedAt(achievement), "$achievement target")
            assertEquals(true, achievement.name in unseenCodes(), "$achievement 알림")
        }
    }

    @Test
    @DisplayName("소급분, 서브태스크, 회수분은 해당 항목에서 세지 않는다")
    fun `excluded events`() {
        // 토요일 새벽 1시에 기한 내 완료한 것처럼 보이는 소급분
        award(awardedAt = SATURDAY_NIGHT, backfilled = true, onTime = true, priority = TicketPriority.URGENT)
        award(type = ExpSourceType.SUBTASK, onTime = true)
        award(priority = TicketPriority.URGENT, revoked = true)

        val achievements = achievements()

        assertEquals(1, progress(achievements, Achievement.WORKER)) // 티켓: 소급분만
        assertEquals(1, progress(achievements, Achievement.URGENT_10))
        assertEquals(1, progress(achievements, Achievement.ON_TIME_20)) // 서브태스크만
        assertNull(achievements.getValue("NIGHT_OWL")["earnedAt"])
        assertEquals(0, count("SELECT COUNT(*) FROM user_achievements WHERE code = 'WEEKEND_10'"))
    }

    @Test
    @DisplayName("심야는 서울 05:00 전까지다")
    fun `night boundary`() {
        award(awardedAt = Instant.parse("2026-12-08T20:00:00Z")) // 서울 12/9 05:00
        assertNull(earnedAt(Achievement.NIGHT_OWL))

        award(awardedAt = Instant.parse("2026-12-08T19:59:59Z")) // 서울 12/9 04:59:59
        assertNotNull(earnedAt(Achievement.NIGHT_OWL))
    }

    @Test
    @DisplayName("프로젝트와 문서는 삭제한 것, 삭제된 프로젝트의 것을 빼고 센다")
    fun `project and document counts`() {
        val active = project(ProjectStatus.ACTIVE)
        project(ProjectStatus.COMPLETED)
        val deleted = project(ProjectStatus.COMPLETED)
        document(active)
        val removed = document(active)
        document(deleted)
        jdbc.update("UPDATE projects SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?", deleted)
        jdbc.update("UPDATE documents SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?", removed)

        val achievements = achievements()

        assertEquals(1, progress(achievements, Achievement.PROJECT_3))
        assertEquals(1, progress(achievements, Achievement.DOCUMENT_10))
    }

    // ---------- 유지, 중복, 동시성 ----------

    @Test
    @DisplayName("획득한 업적과 보상 EXP는 취소해도 유지하고 다시 지급하지 않는다")
    fun `earned stays`() {
        award(amount = 50, type = ExpSourceType.MILESTONE)
        stats()
        stats()

        jdbc.update("UPDATE exp_events SET revoked_at = CURRENT_TIMESTAMP WHERE source_type <> 'ACHIEVEMENT'")

        assertEquals(100, read(stats(), "$.data.totalExp"))
        val first = achievements().getValue("MILESTONE_1")
        assertNotNull(first["earnedAt"])
        assertEquals(mapOf("current" to 1, "target" to 1), first["progress"])
        assertEquals(1, count("SELECT COUNT(*) FROM user_achievements"))
        assertEquals(1, count("SELECT COUNT(*) FROM exp_events WHERE source_type = 'ACHIEVEMENT'"))
    }

    @Test
    @DisplayName("동시에 조회해도 모두 성공하고 한 번만 지급한다")
    fun `concurrent judgement`() {
        award(amount = 50, type = ExpSourceType.MILESTONE)
        val start = CountDownLatch(1)
        val pool = Executors.newFixedThreadPool(8)
        val results = (1..8).map { i ->
            pool.submit<Int> {
                start.await()
                send(HttpMethod.GET, if (i % 2 == 0) "/api/player/stats" else "/api/player/achievements").status
            }
        }
        start.countDown()
        val statuses = results.map { it.get(10, TimeUnit.SECONDS) }
        pool.shutdown()

        assertEquals(List(8) { 200 }, statuses)
        assertEquals(1, count("SELECT COUNT(*) FROM user_achievements"))
        assertEquals(1, count("SELECT COUNT(*) FROM exp_events WHERE source_type = 'ACHIEVEMENT'"))
    }

    // ---------- 첫 판정 ----------

    @Test
    @DisplayName("첫 판정은 알림 없이 지급하고, 보상 EXP는 누적에만 넣는다. 이후 획득은 알린다")
    fun `first judgement is silent`() {
        award(amount = 50, type = ExpSourceType.MILESTONE) // LV1. 보상 100을 더하면 LV2

        val first = stats()
        assertEquals(150, read(first, "$.data.totalExp"))
        assertEquals(2, read(first, "$.data.level"))
        assertNull(JsonPath.read<Any?>(first, "$.data.unseenLevelUp"))
        assertEquals(1, read(first, "$.data.achievementEarned"))
        assertEquals(emptyList<String>(), unseenCodes(first))
        assertEquals(listOf("MILESTONE"), recentTypes())

        seed(AchievementMetric.STREAK, 0 until 14)
        val second = stats()
        assertEquals(listOf("FIRST_STEP", "WORKER", "STREAK_5", "STREAK_14"), unseenCodes(second))
        assertNotNull(JsonPath.read<Any?>(second, "$.data.unseenLevelUp"))
        assertEquals(2, recentTypes().count { it == "ACHIEVEMENT" }) // 일꾼 50, 타오르는 불 150
        // 보상 EXP는 연속 일수와 완료 수에 넣지 않는다
        assertEquals(14, read(second, "$.data.longestStreak"))
        assertEquals(14, read(second, "$.data.completedTicketCount"))
    }

    @Test
    @DisplayName("첫 판정 전에 안 본 레벨업이 있으면 그대로 알리고 도착 레벨에 보상을 반영한다")
    fun `pending level up is kept`() {
        award(amount = 200, type = ExpSourceType.MILESTONE) // LV2. 보상을 더하면 LV3

        val body = stats()

        assertEquals(1, read(body, "$.data.unseenLevelUp.fromLevel"))
        assertEquals(3, read(body, "$.data.unseenLevelUp.toLevel"))
    }

    // ---------- 도감 ----------

    @Test
    @DisplayName("도감은 선언 순서이고, 숨김 업적은 획득 전까지 가린다")
    fun `list and mask`() {
        val body = get("/api/player/achievements")

        assertEquals(Achievement.entries.map { it.name }, JsonPath.read<List<String>>(body, "$.data[*].code"))
        assertEquals(
            mapOf(
                "code" to "NIGHT_OWL", "name" to "???", "description" to "숨겨진 업적", "hidden" to true,
                "earnedAt" to null, "progress" to null, "reward" to null,
            ),
            byCode(body).getValue("NIGHT_OWL"),
        )
        assertEquals(mapOf("type" to "ITEM", "itemCode" to "GLASSES", "name" to "안경"), byCode(body).getValue("HUNDRED")["reward"])
        assertEquals(mapOf("type" to "EXP", "amount" to 50), byCode(body).getValue("WORKER")["reward"])

        award(awardedAt = SATURDAY_NIGHT)
        val earned = achievements().getValue("NIGHT_OWL")
        assertEquals("올빼미", earned["name"])
        assertEquals(mapOf("type" to "TITLE", "name" to "올빼미"), earned["reward"])
    }

    // ---------- 착용, 확인 ----------

    @Test
    @DisplayName("획득한 칭호와 아이템을 착용하고, null로 해제한다")
    fun `equip and release`() {
        seed(AchievementMetric.URGENT, 0 until 10) // 칭호(FIRST_STEP), 검
        stats()

        val equipped = equip("""{"titleCode":"FIRST_STEP","head":null,"face":null,"hand":"SWORD"}""")
        assertEquals(200, equipped.status, equipped.body())
        assertEquals(
            mapOf("code" to "FIRST_STEP", "name" to "초보 모험가"),
            JsonPath.read<Map<String, Any>>(equipped.body(), "$.data.title"),
        )
        assertEquals("SWORD", JsonPath.read<String>(stats(), "$.data.equipment.hand"))

        val released = equip("""{"titleCode":null,"head":null,"face":null,"hand":null}""")
        assertNull(JsonPath.read<Any?>(released.body(), "$.data.title"))
        assertNull(JsonPath.read<Any?>(released.body(), "$.data.equipment.hand"))
    }

    @Test
    @DisplayName("미획득, 부위 불일치, 칭호가 아닌 code는 400이고 착용은 바뀌지 않는다")
    fun `invalid equipment`() {
        seed(AchievementMetric.URGENT, 0 until 10)
        stats()
        equip("""{"hand":"SWORD"}""")

        listOf(
            """{"hand":"STAFF"}""",          // 미획득 아이템
            """{"head":"SWORD"}""",          // 부위 불일치
            """{"titleCode":"NIGHT_OWL"}""", // 미획득 칭호
            """{"titleCode":"URGENT_10"}""", // 획득했지만 칭호가 아닌 업적
            """{"titleCode":"NOPE"}""",
            """{"hand":"CROWN"}""",
        ).forEach {
            val response = equip(it)
            assertEquals(400, response.status, it)
            assertEquals("INVALID_INPUT", JsonPath.read<String>(response.body(), "$.error.code"))
        }

        assertEquals("SWORD", JsonPath.read<String>(stats(), "$.data.equipment.hand"))
    }

    @Test
    @DisplayName("ack는 보낸 업적만 확인하고, 모르는 code와 빈 배열도 204다")
    fun `acknowledge achievements`() {
        stats() // 첫 판정
        seed(AchievementMetric.TICKET, 0 until 10)
        assertEquals(listOf("FIRST_STEP", "WORKER"), unseenCodes())

        assertEquals(204, ack("""{"codes":[]}""").status)
        assertEquals(204, ack("""{"codes":["FIRST_STEP","NIGHT_OWL","NOPE"]}""").status)
        assertEquals(204, ack("""{"codes":["FIRST_STEP"]}""").status)

        assertEquals(listOf("WORKER"), unseenCodes())
        assertEquals(400, ack("{}").status)
    }

    @Test
    @DisplayName("업적, 착용, 알림 확인은 계정별이다")
    fun `accounts are separated`() {
        stats(other)
        seed(AchievementMetric.URGENT, 0 until 10, userId = other)
        stats(other)

        assertEquals(0, read(stats(), "$.data.achievementEarned"))
        assertEquals(400, equip("""{"hand":"SWORD"}""").status)
        assertEquals(204, ack("""{"codes":["FIRST_STEP"]}""").status)
        assertEquals(true, "FIRST_STEP" in unseenCodes(stats(other)))
    }

    // ---------- 도우미 ----------

    /** 기준별로 [range]번째 기록을 만든다 */
    private fun seed(metric: AchievementMetric, range: IntRange, userId: Long = me) = range.forEach {
        when (metric) {
            AchievementMetric.TICKET -> award(userId = userId)
            AchievementMetric.STREAK -> award(userId = userId, awardedAt = WEDNESDAY.minus(it.toLong(), ChronoUnit.DAYS))
            AchievementMetric.MILESTONE -> award(userId = userId, type = ExpSourceType.MILESTONE)
            AchievementMetric.ON_TIME -> award(userId = userId, onTime = true)
            AchievementMetric.URGENT -> award(userId = userId, priority = TicketPriority.URGENT)
            AchievementMetric.PROJECT -> project(ProjectStatus.COMPLETED)
            AchievementMetric.DOCUMENT -> document(project(ProjectStatus.ACTIVE))
            AchievementMetric.WEEKEND -> award(userId = userId, awardedAt = SATURDAY)
            AchievementMetric.NIGHT -> award(userId = userId, awardedAt = SATURDAY_NIGHT)
        }
    }

    private fun award(
        amount: Int = 1,
        type: ExpSourceType = ExpSourceType.TICKET,
        awardedAt: Instant = WEDNESDAY,
        backfilled: Boolean = false,
        priority: TicketPriority? = null,
        onTime: Boolean = false,
        revoked: Boolean = false,
        userId: Long = me,
    ) {
        val event = ExpEvent(
            userId, type, ++nextSourceId, "대상 $nextSourceId", amount, awardedAt, backfilled, priority, onTime,
        )
        if (revoked) event.revoke(NOW)
        expEventRepository.save(event)
    }

    private fun project(status: ProjectStatus) = projectRepository.save(Project(name = "p", status = status)).id!!

    private fun document(projectId: Long) =
        documentRepository.save(Document(projectId = projectId, title = "t", content = "c")).id!!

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

    private fun byCode(body: String) =
        JsonPath.read<List<Map<String, Any?>>>(body, "$.data").associateBy { it["code"] as String }

    private fun achievements() = byCode(get("/api/player/achievements"))

    private fun earnedAt(achievement: Achievement) = achievements().getValue(achievement.name)["earnedAt"]

    private fun progress(achievements: Map<String, Map<String, Any?>>, achievement: Achievement) =
        (achievements.getValue(achievement.name)["progress"] as Map<*, *>)["current"]

    private fun unseenCodes(body: String = stats()) =
        JsonPath.read<List<String>>(body, "$.data.unseenAchievements[*].code")

    private fun recentTypes() =
        JsonPath.read<List<String>>(get("/api/player/exp-events?limit=50"), "$.data[*].sourceType")

    private fun equip(body: String) = send(HttpMethod.PUT, "/api/player/equipment", body)

    private fun ack(body: String) = send(HttpMethod.POST, "/api/player/achievements/ack", body)

    private fun read(body: String, path: String): Int = JsonPath.read(body, path)

    private fun count(sql: String) = jdbc.queryForObject(sql, Int::class.java)

    companion object {
        /** 서울 2026-12-10(목) 12:00 */
        val NOW: Instant = Instant.parse("2026-12-10T03:00:00Z")

        /** 서울 12/9(수) 12:00 */
        private val WEDNESDAY = Instant.parse("2026-12-09T03:00:00Z")

        /** 서울 12/5(토) 12:00 */
        private val SATURDAY = Instant.parse("2026-12-05T03:00:00Z")

        /** 서울 12/5(토) 01:00 */
        private val SATURDAY_NIGHT = Instant.parse("2026-12-04T16:00:00Z")
    }
}
