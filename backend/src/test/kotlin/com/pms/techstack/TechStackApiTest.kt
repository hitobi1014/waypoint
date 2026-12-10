package com.pms.techstack

import com.jayway.jsonpath.JsonPath
import com.pms.project.Project
import com.pms.project.ProjectRepository
import com.pms.project.ProjectService
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request
import org.springframework.test.web.servlet.setup.DefaultMockMvcBuilder
import org.springframework.test.web.servlet.setup.MockMvcBuilders
import org.springframework.web.context.WebApplicationContext
import org.springframework.web.util.UriUtils
import tools.jackson.databind.json.JsonMapper

/** HTTP → Service → H2까지 검증한다. LOWER(name) 유니크 인덱스는 H2에 없으므로 여기서는 사전 검사만 확인된다 */
@SpringBootTest(properties = ["spring.datasource.url=jdbc:h2:mem:techstackdb", "spring.jpa.show-sql=false"])
@ActiveProfiles("test")
@DisplayName("기술스택 API 통합 테스트")
class TechStackApiTest {

    @Autowired private lateinit var context: WebApplicationContext
    @Autowired private lateinit var jdbc: JdbcTemplate
    @Autowired private lateinit var projectRepository: ProjectRepository
    @Autowired private lateinit var projectService: ProjectService

    private lateinit var mockMvc: MockMvc
    private var projectId = 0L

    private val json = JsonMapper.builder().build()

    @BeforeEach
    fun setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply<DefaultMockMvcBuilder>(springSecurity())
            .build()
        listOf("project_tech_stacks", "projects").forEach { jdbc.update("DELETE FROM $it") }
        projectId = project("현재 프로젝트")
    }

    @Test
    @DisplayName("생성, 조회, 수정, 삭제. 문자열은 앞뒤 공백을 제거하고 빈 값은 null")
    fun `crud with trimming`() {
        val created = send(HttpMethod.POST, "/api/tech-stacks", body("  React  ", TechCategory.FRONTEND, " 19 ", "   "))
        assertEquals(201, created.status)
        assertEquals("React", created.read<String>("$.data.name"))
        assertEquals("19", created.read<String>("$.data.version"))
        assertEquals(null, created.read<Any?>("$.data.description"))
        val id = created.read<Int>("$.data.id")

        val updated = send(HttpMethod.PATCH, "/api/tech-stacks/$id", body("Vue", TechCategory.ETC, null, " 설명 "))
        assertEquals(200, updated.status)
        assertEquals("Vue", updated.read<String>("$.data.name"))
        assertEquals("ETC", updated.read<String>("$.data.category"))
        assertEquals(null, updated.read<Any?>("$.data.version"))
        assertEquals("설명", updated.read<String>("$.data.description"))
        assertEquals("Vue", list().read<String>("$.data[0].name"))

        assertEquals(204, send(HttpMethod.DELETE, "/api/tech-stacks/$id").status)
        assertEquals(emptyList<Any>(), list().read<List<Any>>("$.data"))
        assertEquals(404, send(HttpMethod.DELETE, "/api/tech-stacks/$id").status)
        assertEquals(
            "TECH_STACK_NOT_FOUND",
            send(HttpMethod.PATCH, "/api/tech-stacks/$id", body("x")).read<String>("$.error.code")
        )
    }

    @Test
    @DisplayName("검증 실패는 400 INVALID_INPUT, 길이는 공백 제거 후 기준")
    fun `validation`() {
        assertEquals(201, create("  " + "a".repeat(100) + "  ", version = "v".repeat(50), description = "d".repeat(200)).status)
        listOf(
            body("   "),
            body("a".repeat(101)),
            body("b", version = "v".repeat(51)),
            body("c", description = "d".repeat(201)),
            """{"projectId":$projectId,"category":"MOBILE","name":"x"}""",
            """{"projectId":$projectId,"name":"x"}""",
            """{"projectId":$projectId,"category":"ETC"}""",
        ).forEach {
            val result = send(HttpMethod.POST, "/api/tech-stacks", it)
            assertEquals(400, result.status, it)
            assertEquals("INVALID_INPUT", result.read<String>("$.error.code"))
        }
    }

    @Test
    @DisplayName("분류 선언 순서(알파벳순 아님) → 등록 순. 수정해도 순서는 유지")
    fun `ordering`() {
        create("Docker", TechCategory.DEVOPS)
        create("기타", TechCategory.ETC)
        create("Spring", TechCategory.BACKEND)
        val first = create("React", TechCategory.FRONTEND).read<Int>("$.data.id")
        create("Vite", TechCategory.FRONTEND)
        create("Kotlin", TechCategory.LANGUAGE)
        create("Supabase", TechCategory.DATABASE)

        assertEquals(listOf("Kotlin", "React", "Vite", "Spring", "Supabase", "Docker", "기타"), names())

        send(HttpMethod.PATCH, "/api/tech-stacks/$first", body("React 수정", TechCategory.FRONTEND))
        assertEquals(listOf("Kotlin", "React 수정", "Vite", "Spring", "Supabase", "Docker", "기타"), names())

        // 분류를 바꾸면 새 분류 안에서 등록 순 (Spring보다 늦게, 아무것도 없던 TOOL 앞)
        send(HttpMethod.PATCH, "/api/tech-stacks/$first", body("React 수정", TechCategory.BACKEND))
        assertEquals(listOf("Kotlin", "Vite", "Spring", "React 수정", "Supabase", "Docker", "기타"), names())
    }

    @Test
    @DisplayName("이름 중복은 대소문자, 앞뒤 공백, 분류와 무관하게 409. 자기 이름의 대소문자 변경은 성공")
    fun `duplicate name`() {
        val id = create("react", TechCategory.FRONTEND).read<Int>("$.data.id")
        val vue = create("Vue", TechCategory.FRONTEND).read<Int>("$.data.id")

        listOf(body("react"), body("REACT"), body("  React  "), body("React", TechCategory.TOOL)).forEach {
            val result = send(HttpMethod.POST, "/api/tech-stacks", it)
            assertEquals(409, result.status, it)
            assertEquals("TECH_STACK_DUPLICATE", result.read<String>("$.error.code"))
        }
        assertEquals(409, send(HttpMethod.PATCH, "/api/tech-stacks/$vue", body("React")).status)
        assertEquals(200, send(HttpMethod.PATCH, "/api/tech-stacks/$id", body("React")).status)

        // 다른 프로젝트에는 같은 이름을 쓸 수 있다
        assertEquals(201, create("React", projectId = project("다른 프로젝트")).status)
    }

    @Test
    @DisplayName("없거나 삭제된 프로젝트의 항목은 조회, 생성, 수정, 삭제, 추천할 수 없다")
    fun `deleted project`() {
        val id = create("React").read<Int>("$.data.id")
        projectService.deleteProject(projectId)

        listOf(
            send(HttpMethod.GET, "/api/tech-stacks?projectId=$projectId"),
            send(HttpMethod.GET, "/api/tech-stacks?projectId=999999"),
            send(HttpMethod.GET, "/api/tech-stacks/suggestions?projectId=$projectId&query=re"),
            create("Vue"),
            send(HttpMethod.PATCH, "/api/tech-stacks/$id", body("Vue")),
            send(HttpMethod.DELETE, "/api/tech-stacks/$id"),
        ).forEach {
            assertEquals(404, it.status)
            assertEquals("PROJECT_NOT_FOUND", it.read<String>("$.error.code"))
        }
    }

    @Test
    @DisplayName("추천: 현재 프로젝트의 이름과 삭제된 프로젝트는 제외, 대소문자는 묶어 최근 표기와 분류를 사용")
    fun `suggestions`() {
        val old = project("옛 프로젝트")
        val recent = project("최근 프로젝트")
        val deleted = project("삭제될 프로젝트")
        create("react", TechCategory.ETC, projectId = old)
        create("React", TechCategory.FRONTEND, projectId = recent)
        create("Redis", TechCategory.DATABASE, projectId = old)
        create("Preact", TechCategory.FRONTEND, projectId = old)
        create("Relay", TechCategory.TOOL, projectId = deleted)
        create("ReCharts", TechCategory.TOOL, projectId = old)
        create("recharts", TechCategory.TOOL) // 현재 프로젝트에 있음
        projectService.deleteProject(deleted)

        val result = suggest("RE")

        assertEquals(listOf("Preact", "React", "Redis"), result.read<List<String>>("$.data[*].name"))
        assertEquals("FRONTEND", result.read<String>("$.data[1].category"))
        assertEquals(setOf("name", "category"), result.read<Map<String, Any>>("$.data[0]").keys)
        assertEquals(emptyList<Any>(), suggest("").read<List<Any>>("$.data"))
        assertEquals(emptyList<Any>(), suggest("   ").read<List<Any>>("$.data"))
        assertEquals(emptyList<Any>(), send(HttpMethod.GET, "/api/tech-stacks/suggestions?projectId=$projectId").read<List<Any>>("$.data"))
    }

    @Test
    @DisplayName("추천: %, _, !는 글자로 검색하고 이름순 최대 10개")
    fun `suggestions escape and limit`() {
        val other = project("다른 프로젝트")
        listOf("100%", "a_b", "axb", "hey!", "C#").forEach { create(it, projectId = other) }
        (11 downTo 0).forEach { create("lib-%02d".format(it), projectId = other) }

        assertEquals(listOf("100%"), suggestNames("%"))
        assertEquals(listOf("a_b"), suggestNames("_"))
        assertEquals(listOf("a_b"), suggestNames("a_b"))
        assertEquals(listOf("hey!"), suggestNames("!"))
        assertEquals((0..9).map { "lib-%02d".format(it) }, suggestNames("lib"))
    }

    // ---------- helpers ----------

    private class Result(val status: Int, val text: String) {
        fun <T> read(path: String): T = JsonPath.read(text, path)
    }

    private fun send(method: HttpMethod, url: String, body: String? = null): Result =
        send(request(method, url), body)

    private fun send(
        builder: org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder,
        body: String?,
    ): Result {
        builder.with(user("tester")).with(csrf())
        if (body != null) builder.contentType(MediaType.APPLICATION_JSON).content(body)
        val response = mockMvc.perform(builder).andReturn().response
        response.characterEncoding = "UTF-8"
        return Result(response.status, response.contentAsString)
    }

    private fun body(
        name: String,
        category: TechCategory = TechCategory.ETC,
        version: String? = null,
        description: String? = null,
        projectId: Long = this.projectId,
    ) = json.writeValueAsString(
        mapOf("projectId" to projectId, "category" to category, "name" to name, "version" to version, "description" to description)
    )

    private fun create(
        name: String,
        category: TechCategory = TechCategory.ETC,
        version: String? = null,
        description: String? = null,
        projectId: Long = this.projectId,
    ) = send(HttpMethod.POST, "/api/tech-stacks", body(name, category, version, description, projectId))

    private fun list() = send(HttpMethod.GET, "/api/tech-stacks?projectId=$projectId")
    private fun names() = list().read<List<String>>("$.data[*].name")

    private fun suggest(query: String): Result {
        val encoded = UriUtils.encode(query, Charsets.UTF_8)
        return send(request(HttpMethod.GET, java.net.URI("/api/tech-stacks/suggestions?projectId=$projectId&query=$encoded")), null)
    }

    private fun suggestNames(query: String) = suggest(query).read<List<String>>("$.data[*].name")

    private fun project(name: String) = projectRepository.save(Project(name = name)).id!!
}
