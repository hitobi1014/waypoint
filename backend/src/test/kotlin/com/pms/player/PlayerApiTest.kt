package com.pms.player

import com.jayway.jsonpath.JsonPath
import com.pms.auth.entity.User
import com.pms.auth.repository.UserRepository
import com.pms.auth.security.UserPrincipal
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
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
import java.nio.charset.StandardCharsets
import java.time.Instant
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

@SpringBootTest(properties = ["spring.datasource.url=jdbc:h2:mem:playerdb", "spring.jpa.show-sql=false"])
@ActiveProfiles("test")
@Import(PlayerApiTest.ClockOverride::class)
@DisplayName("플레이어 API 통합 테스트")
class PlayerApiTest {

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

    private lateinit var mockMvc: MockMvc
    private var me = 0L
    private var other = 0L
    private var nextSourceId = 0L

    @BeforeEach
    fun setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply<DefaultMockMvcBuilder>(springSecurity())
            .build()
        listOf("exp_events", "user_achievements", "player_profiles", "users").forEach { jdbc.update("DELETE FROM $it") }
        me = userRepository.save(User.github(1L, "me", null, null)).id!!
        other = userRepository.save(User.github(2L, "other", null, null)).id!!
    }

    // ---------- stats ----------

    @Test
    @DisplayName("기록이 없는 계정은 기본값이다 (첫 판정 기록을 위해 프로필이 생긴다)")
    fun `default stats`() {
        val body = get("/api/player/stats")

        assertEquals(
            mapOf(
                "level" to 1, "totalExp" to 0, "expIntoLevel" to 0, "expToNextLevel" to 100,
                "currentStreak" to 0, "longestStreak" to 0, "completedTicketCount" to 0,
                "mascotName" to "몽이", "effectsEnabled" to true, "unseenLevelUp" to null,
                "title" to null, "equipment" to mapOf("head" to null, "face" to null, "hand" to null),
                "achievementEarned" to 0, "achievementTotal" to 16, "unseenAchievements" to emptyList<Any>(),
                "unseenQuests" to emptyList<Any>(),
            ),
            JsonPath.read<Map<String, Any?>>(body, "$.data"),
        )
        assertEquals(1, profileCount())
    }

    @Test
    @DisplayName("회수분은 빼고, 소급분은 EXP와 완료 수에만 넣는다")
    fun `stats from events`() {
        award(50, "2026-12-07T03:00:00Z")
        award(30, "2026-12-08T03:00:00Z")
        award(5, "2026-12-10T01:00:00Z", type = ExpSourceType.SUBTASK)
        award(50, "2026-12-09T03:00:00Z", type = ExpSourceType.MILESTONE) // 연속 일수에는 세지 않는다
        award(20, "2026-12-09T03:00:00Z", backfilled = true)             // 연속 일수에는 세지 않는다
        award(20, "2026-12-09T03:00:00Z", revokedAt = "2026-12-09T04:00:00Z")

        val body = get("/api/player/stats")

        // 이력 155 + 첫 클리어 업적 보상 100
        assertEquals(255, read(body, "$.data.totalExp"))
        assertEquals(3, read(body, "$.data.level"))
        assertEquals(5, read(body, "$.data.expIntoLevel"))
        assertEquals(200, read(body, "$.data.expToNextLevel"))
        assertEquals(3, read(body, "$.data.completedTicketCount")) // 50, 30, 소급 20
        assertEquals(1, read(body, "$.data.currentStreak"))        // 12/9(수)에 끊겼다
        assertEquals(2, read(body, "$.data.longestStreak"))
    }

    // ---------- activity ----------

    @Test
    @DisplayName("잔디는 서울 날짜로 묶어 오름차순이고, 이번 주 월요일부터 센다")
    fun `activity`() {
        award(10, "2026-12-06T14:59:59Z") // 서울 12/6(일) 23:59 → 지난주
        award(10, "2026-12-06T15:00:00Z") // 서울 12/7(월) 00:00
        award(10, "2026-12-10T01:00:00Z")
        award(5, "2026-12-10T02:00:00Z", type = ExpSourceType.SUBTASK)
        award(50, "2026-12-08T03:00:00Z", type = ExpSourceType.MILESTONE)
        award(10, "2026-12-08T03:00:00Z", backfilled = true)
        award(10, "2026-12-08T03:00:00Z", revokedAt = "2026-12-08T04:00:00Z")

        val thisWeek = get("/api/player/activity?weeks=1")
        assertEquals(listOf("2026-12-07", "2026-12-10"), JsonPath.read<List<String>>(thisWeek, "$.data[*].date"))
        assertEquals(listOf(1, 2), JsonPath.read<List<Int>>(thisWeek, "$.data[*].count"))

        val twoWeeks = get("/api/player/activity?weeks=2")
        assertEquals("2026-12-06", JsonPath.read<String>(twoWeeks, "$.data[0].date"))
        assertEquals(3, JsonPath.read<List<Any>>(get("/api/player/activity"), "$.data").size)
    }

    // ---------- exp-events ----------

    @Test
    @DisplayName("최근 이력은 회수 시각(없으면 지급 시각) 내림차순이고 소급분은 없다")
    fun `exp events`() {
        val old = award(10, "2026-12-01T00:00:00Z", revokedAt = "2026-12-09T00:00:00Z")
        val recent = award(20, "2026-12-08T00:00:00Z")
        val oldest = award(50, "2026-12-02T00:00:00Z", type = ExpSourceType.MILESTONE)
        award(30, "2026-12-10T00:00:00Z", backfilled = true)

        val body = get("/api/player/exp-events")

        assertEquals(listOf(old, recent, oldest), ids(body))
        assertEquals("2026-12-09T00:00:00Z", JsonPath.read<String>(body, "$.data[0].revokedAt"))
        assertNull(JsonPath.read<Any?>(body, "$.data[1].revokedAt"))
        assertEquals(listOf(old), ids(get("/api/player/exp-events?limit=1")))
    }

    // ---------- 레벨업 확인 ----------

    @Test
    @DisplayName("ack는 본 레벨을 올리기만 하고, 현재보다 높으면 400이다")
    fun `acknowledge level up`() {
        award(300, "2026-12-10T00:00:00Z") // LV3
        assertEquals(1, read(get("/api/player/stats"), "$.data.unseenLevelUp.fromLevel"))
        assertEquals(3, read(get("/api/player/stats"), "$.data.unseenLevelUp.toLevel"))

        val tooHigh = ack(4)
        assertEquals(400, tooHigh.status)
        assertEquals("INVALID_INPUT", JsonPath.read<String>(tooHigh.contentAsString, "$.error.code"))

        assertEquals(204, ack(3).status)
        assertNull(JsonPath.read<Any?>(get("/api/player/stats"), "$.data.unseenLevelUp"))
        assertEquals(204, ack(2).status)
        assertEquals(3, seenLevel())

        // 회수로 레벨이 내려간 뒤에도 본 레벨은 유지되고, 다시 올라도 알리지 않는다
        jdbc.update("UPDATE exp_events SET revoked_at = CURRENT_TIMESTAMP")
        assertEquals(204, ack(3).status)
        jdbc.update("UPDATE exp_events SET revoked_at = NULL")
        assertNull(JsonPath.read<Any?>(get("/api/player/stats"), "$.data.unseenLevelUp"))
    }

    // ---------- 설정 ----------

    @Test
    @DisplayName("설정은 보낸 항목만 바꾸고 이름은 앞뒤 공백을 제거한다")
    fun `update settings`() {
        val renamed = send(HttpMethod.PATCH, "/api/player/settings", """{"mascotName":"  콩이  "}""")
        assertEquals(200, renamed.status)
        assertEquals("콩이", JsonPath.read<String>(renamed.body(), "$.data.mascotName"))
        assertEquals(true, JsonPath.read<Boolean>(renamed.body(), "$.data.effectsEnabled"))

        send(HttpMethod.PATCH, "/api/player/settings", """{"effectsEnabled":false}""")
        val stats = get("/api/player/stats")
        assertEquals("콩이", JsonPath.read<String>(stats, "$.data.mascotName"))
        assertEquals(false, JsonPath.read<Boolean>(stats, "$.data.effectsEnabled"))
    }

    @Test
    @DisplayName("잘못된 요청은 400 INVALID_INPUT")
    fun `validation`() {
        val bad = listOf(
            send(HttpMethod.PATCH, "/api/player/settings", """{"mascotName":"   "}"""),
            send(HttpMethod.PATCH, "/api/player/settings", """{"mascotName":"${"가".repeat(21)}"}"""),
            send(HttpMethod.PATCH, "/api/player/settings", """{"mascotName":"${"😀".repeat(11)}"}"""), // UTF-16 22
            send(HttpMethod.GET, "/api/player/activity?weeks=0"),
            send(HttpMethod.GET, "/api/player/activity?weeks=54"),
            send(HttpMethod.GET, "/api/player/exp-events?limit=0"),
            send(HttpMethod.GET, "/api/player/exp-events?limit=51"),
            ack(0),
            send(HttpMethod.POST, "/api/player/level-up/ack", "{}"),
        )

        bad.forEach {
            assertEquals(400, it.status, it.body())
            assertEquals("INVALID_INPUT", JsonPath.read<String>(it.body(), "$.error.code"))
        }
        assertEquals(200, send(HttpMethod.PATCH, "/api/player/settings", """{"mascotName":"${"가".repeat(20)}"}""").status)
    }

    // ---------- 계정 분리, 인증, 동시성 ----------

    @Test
    @DisplayName("다른 계정의 이력과 설정은 보이지 않는다")
    fun `accounts are separated`() {
        award(300, "2026-12-10T00:00:00Z", userId = other)
        send(HttpMethod.PATCH, "/api/player/settings", """{"mascotName":"남의것"}""", userId = other)

        val stats = get("/api/player/stats")
        assertEquals(0, read(stats, "$.data.totalExp"))
        assertEquals("몽이", JsonPath.read<String>(stats, "$.data.mascotName"))
        assertTrue(ids(get("/api/player/exp-events")).isEmpty())
        assertTrue(JsonPath.read<List<Any>>(get("/api/player/activity"), "$.data").isEmpty())
        assertEquals(400, ack(3).status)
    }

    @Test
    @DisplayName("로그인하지 않으면 401")
    fun `unauthenticated`() {
        val response = mockMvc.perform(request(HttpMethod.GET, "/api/player/stats")).andReturn().response

        assertEquals(401, response.status)
    }

    @Test
    @DisplayName("프로필이 없는 계정에 설정 요청이 동시에 와도 모두 성공하고 행은 1개다")
    fun `concurrent first write`() {
        val start = CountDownLatch(1)
        val pool = Executors.newFixedThreadPool(8)
        val results = (1..8).map { i ->
            pool.submit<Int> {
                start.await()
                send(HttpMethod.PATCH, "/api/player/settings", """{"mascotName":"이름$i"}""").status
            }
        }
        start.countDown()
        val statuses = results.map { it.get(10, TimeUnit.SECONDS) }
        pool.shutdown()

        assertEquals(List(8) { 200 }, statuses)
        assertEquals(1, profileCount())
    }

    // ---------- 도우미 ----------

    private fun award(
        amount: Int,
        awardedAt: String,
        type: ExpSourceType = ExpSourceType.TICKET,
        backfilled: Boolean = false,
        revokedAt: String? = null,
        userId: Long = me,
    ): Long {
        val event = ExpEvent(userId, type, ++nextSourceId, "대상 $nextSourceId", amount, Instant.parse(awardedAt), backfilled)
        revokedAt?.let { event.revoke(Instant.parse(it)) }
        return expEventRepository.save(event).id!!
    }

    private fun send(method: HttpMethod, path: String, body: String? = null, userId: Long = me) =
        mockMvc.perform(
            request(method, path)
                .with(authentication(UserPrincipal(userId).let { UsernamePasswordAuthenticationToken(it, null, it.authorities) }))
                .with(csrf())
                .apply { if (body != null) contentType(MediaType.APPLICATION_JSON).content(body) }
        ).andReturn().response

    private fun org.springframework.mock.web.MockHttpServletResponse.body() = getContentAsString(StandardCharsets.UTF_8)

    private fun get(path: String): String {
        val response = send(HttpMethod.GET, path)
        assertEquals(200, response.status, response.body())
        return response.body()
    }

    private fun ack(level: Int) = send(HttpMethod.POST, "/api/player/level-up/ack", """{"level":$level}""")

    private fun read(body: String, path: String): Int = JsonPath.read(body, path)

    private fun ids(body: String) = JsonPath.read<List<Number>>(body, "$.data[*].id").map { it.toLong() }

    private fun profileCount() = jdbc.queryForObject("SELECT COUNT(*) FROM player_profiles", Int::class.java)

    private fun seenLevel() = jdbc.queryForObject("SELECT seen_level FROM player_profiles WHERE user_id = ?", Int::class.java, me)

    companion object {
        /** 서울 2026-12-10(목) 12:00 */
        val NOW: Instant = Instant.parse("2026-12-10T03:00:00Z")
    }
}
