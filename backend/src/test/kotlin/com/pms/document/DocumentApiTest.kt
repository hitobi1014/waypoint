package com.pms.document

import com.jayway.jsonpath.JsonPath
import com.pms.label.Label
import com.pms.label.LabelRepository
import com.pms.label.LabelService
import com.pms.milestone.Milestone
import com.pms.milestone.MilestoneRepository
import com.pms.milestone.MilestoneService
import com.pms.project.Project
import com.pms.project.ProjectRepository
import com.pms.project.ProjectService
import jakarta.persistence.EntityManagerFactory
import org.hibernate.SessionFactory
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotEquals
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
import tools.jackson.databind.json.JsonMapper

/**
 * HTTP → Service → H2까지 실제 커밋으로 검증한다 (updated_at, version 변화를 보려면 테스트 트랜잭션이 없어야 한다).
 * 데이터를 커밋하므로 다른 테스트와 DB를 분리한다.
 */
@SpringBootTest(
    properties = [
        "spring.datasource.url=jdbc:h2:mem:documentdb",
        "spring.jpa.properties.hibernate.generate_statistics=true",
        "spring.jpa.show-sql=false",
    ]
)
@ActiveProfiles("test")
@DisplayName("문서 API 통합 테스트")
class DocumentApiTest {

    @Autowired private lateinit var context: WebApplicationContext
    @Autowired private lateinit var jdbc: JdbcTemplate
    @Autowired private lateinit var entityManagerFactory: EntityManagerFactory
    @Autowired private lateinit var projectRepository: ProjectRepository
    @Autowired private lateinit var projectService: ProjectService
    @Autowired private lateinit var milestoneRepository: MilestoneRepository
    @Autowired private lateinit var milestoneService: MilestoneService
    @Autowired private lateinit var labelRepository: LabelRepository
    @Autowired private lateinit var labelService: LabelService

    private lateinit var mockMvc: MockMvc
    private var projectId = 0L

    private val json = JsonMapper.builder().build()

    @BeforeEach
    fun setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply<DefaultMockMvcBuilder>(springSecurity())
            .build()
        listOf("document_labels", "documents", "milestones", "labels", "projects")
            .forEach { jdbc.update("DELETE FROM $it") }
        projectId = projectRepository.save(Project(name = "프로젝트")).id!!
    }

    // ---------- 생성, 조회, 수정, 삭제, 복구 ----------

    @Test
    @DisplayName("생성하면 201과 상세 응답, 본문은 원문 그대로이고 목록에는 본문이 없다")
    fun `create and read`() {
        val milestone = milestone(projectId, "MVP")
        val label = label("기획")
        val content = "# 제목\n\n  - 들여쓰기  \n<script>&</script> 😀"

        val created = send(HttpMethod.POST, "/api/documents", body(content = content, milestoneId = milestone, labelIds = listOf(label)))
        assertEquals(201, created.status)
        val id = created.long("$.data.id")
        assertEquals(0L, created.long("$.data.version"))

        val detail = send(HttpMethod.GET, "/api/documents/$id")
        assertEquals(content, detail.read<String>("$.data.content"))
        assertEquals("MVP", detail.read<String>("$.data.milestoneTitle"))
        assertEquals(listOf("기획"), detail.read<List<String>>("$.data.labels[*].name"))

        val list = send(HttpMethod.GET, "/api/documents?projectId=$projectId")
        assertEquals(setOf("id", "projectId", "milestoneId", "milestoneTitle", "title", "labels", "pinnedAt", "updatedAt"),
            list.read<Map<String, Any?>>("$.data[0]").keys)
    }

    @Test
    @DisplayName("본문 빈 문자열은 허용, 제목 공백과 길이 초과는 400")
    fun `validation`() {
        assertEquals(201, send(HttpMethod.POST, "/api/documents", body(content = "")).status)
        assertEquals(201, send(HttpMethod.POST, "/api/documents", body(title = "가".repeat(200), content = "a".repeat(100_000))).status)
        assertEquals(400, send(HttpMethod.POST, "/api/documents", body(title = "   ")).status)
        assertEquals(400, send(HttpMethod.POST, "/api/documents", body(title = "가".repeat(201))).status)

        val tooLong = send(HttpMethod.POST, "/api/documents", body(content = "a".repeat(100_001)))
        assertEquals(400, tooLong.status)
        assertEquals("content", tooLong.read<String>("$.error.fieldErrors[0].field"))
        // 본문은 응답에 되돌려 보내지 않는다
        assert(tooLong.text.length < 1_000)

        assertEquals(400, send(HttpMethod.POST, "/api/documents", """{"projectId":$projectId,"title":"t","content":null}""").status)
    }

    @Test
    @DisplayName("수정은 전체 교체하고 version, updatedAt이 올라가며 응답 version으로 다시 저장할 수 있다")
    fun `update replaces all fields`() {
        val milestone = milestone(projectId, "MVP")
        val label = label("기획")
        val id = create(body(milestoneId = milestone, labelIds = listOf(label)))
        val before = detail(id)

        val first = send(HttpMethod.PATCH, "/api/documents/$id", update(title = "새 제목", version = 0))
        assertEquals(200, first.status)
        assertEquals(1L, first.long("$.data.version"))
        assertNotEquals(before.read<String>("$.data.updatedAt"), first.read<String>("$.data.updatedAt"))
        assertEquals(null, first.read<Any?>("$.data.milestoneId"))
        assertEquals(emptyList<Any>(), first.read<List<Any>>("$.data.labels"))
        // 저장된 값과 응답이 같다
        assertEquals(first.read<String>("$.data.updatedAt").take(23), detail(id).read<String>("$.data.updatedAt").take(23))

        assertEquals(200, send(HttpMethod.PATCH, "/api/documents/$id", update(title = "또 수정", version = 1)).status)
    }

    @Test
    @DisplayName("라벨만 바꿔도 version과 updatedAt이 올라가고, 아무것도 안 바꾸면 그대로다")
    fun `label only change bumps version`() {
        val label = label("기획")
        val id = create(body())
        val before = detail(id)

        val labelOnly = send(HttpMethod.PATCH, "/api/documents/$id", update(labelIds = listOf(label), version = 0))
        assertEquals(1L, labelOnly.long("$.data.version"))
        assertNotEquals(before.read<String>("$.data.updatedAt"), labelOnly.read<String>("$.data.updatedAt"))

        val unchanged = send(HttpMethod.PATCH, "/api/documents/$id", update(labelIds = listOf(label), version = 1))
        assertEquals(1L, unchanged.long("$.data.version"))

        val removed = send(HttpMethod.PATCH, "/api/documents/$id", update(version = 1))
        assertEquals(2L, removed.long("$.data.version"))
    }

    @Test
    @DisplayName("version이 다르면 409 DOCUMENT_VERSION_CONFLICT, 아무것도 바뀌지 않는다")
    fun `version conflict`() {
        val label = label("기획")
        val id = create(body())
        send(HttpMethod.PATCH, "/api/documents/$id", update(title = "먼저 저장", version = 0))

        val conflict = send(HttpMethod.PATCH, "/api/documents/$id", update(title = "늦은 저장", labelIds = listOf(label), version = 0))

        assertEquals(409, conflict.status)
        assertEquals("DOCUMENT_VERSION_CONFLICT", conflict.read<String>("$.error.code"))
        assertEquals("먼저 저장", detail(id).read<String>("$.data.title"))
        assertEquals(emptyList<Any>(), detail(id).read<List<Any>>("$.data.labels"))
        assertEquals(400, send(HttpMethod.PATCH, "/api/documents/$id", """{"title":"t","content":""}""").status)
    }

    @Test
    @DisplayName("삭제하면 조회되지 않고, 복구하면 라벨까지 되살아난다")
    fun `delete and restore`() {
        val label = label("기획")
        val id = create(body(labelIds = listOf(label)))
        send(HttpMethod.PATCH, "/api/documents/$id", update(title = "v1", labelIds = listOf(label), version = 0))

        assertEquals(204, send(HttpMethod.DELETE, "/api/documents/$id").status)
        assertEquals(404, send(HttpMethod.GET, "/api/documents/$id").status)
        assertEquals(emptyList<Any>(), list().read<List<Any>>("$.data"))
        assertEquals(0, totalDocuments())

        val restored = send(HttpMethod.PATCH, "/api/documents/$id/restore")
        assertEquals(200, restored.status)
        assertEquals(1L, restored.long("$.data.version"))
        assertEquals(listOf("기획"), restored.read<List<String>>("$.data.labels[*].name"))
        assertEquals(1, totalDocuments())
        // 이미 살아 있는 문서를 복구해도 성공
        assertEquals(200, send(HttpMethod.PATCH, "/api/documents/$id/restore").status)
        assertEquals(404, send(HttpMethod.PATCH, "/api/documents/999999/restore").status)
    }

    // ---------- 고정, 정렬 ----------

    @Test
    @DisplayName("고정 문서가 고정한 순서로 먼저, 나머지는 최근 수정 순")
    fun `ordering`() {
        val a = create(body(title = "a"))
        val b = create(body(title = "b"))
        val c = create(body(title = "c"))
        val d = create(body(title = "d"))
        send(HttpMethod.PUT, "/api/documents/$c/pin")
        send(HttpMethod.PUT, "/api/documents/$a/pin")
        send(HttpMethod.PATCH, "/api/documents/$b", update(title = "b 수정", version = 0))

        assertEquals(listOf(c, a, b, d), ids(list()))
    }

    @Test
    @DisplayName("고정, 재고정, 해제는 updatedAt과 version을 바꾸지 않고 재고정은 pinnedAt을 유지한다")
    fun `pin keeps updatedAt and version`() {
        val id = create(body())
        val before = detail(id)
        val updatedAt = before.read<String>("$.data.updatedAt")

        val pinned = send(HttpMethod.PUT, "/api/documents/$id/pin")
        val pinnedAt = pinned.read<String>("$.data.pinnedAt")
        val again = send(HttpMethod.PUT, "/api/documents/$id/pin")
        assertEquals(pinnedAt, again.read<String>("$.data.pinnedAt"))

        // 고정 후에도 같은 version으로 저장할 수 있고, 저장이 고정을 지우지 않는다
        listOf(pinned, again).forEach {
            assertEquals(updatedAt, it.read<String>("$.data.updatedAt"))
            assertEquals(0L, it.long("$.data.version"))
        }
        val edited = send(HttpMethod.PATCH, "/api/documents/$id", update(title = "수정", version = 0))
        assertEquals(pinnedAt, edited.read<String>("$.data.pinnedAt"))

        val unpinned = send(HttpMethod.DELETE, "/api/documents/$id/pin")
        assertEquals(null, unpinned.read<Any?>("$.data.pinnedAt"))
        assertEquals(1L, unpinned.long("$.data.version"))
        assertEquals(edited.read<String>("$.data.updatedAt").take(23), unpinned.read<String>("$.data.updatedAt").take(23))

        val repinned = send(HttpMethod.PUT, "/api/documents/$id/pin")
        assertNotEquals(pinnedAt, repinned.read<String>("$.data.pinnedAt"))
    }

    // ---------- 마일스톤, 라벨, 프로젝트 ----------

    @Test
    @DisplayName("다른 프로젝트나 삭제된 마일스톤 연결은 400")
    fun `invalid milestone`() {
        val other = projectRepository.save(Project(name = "다른 프로젝트")).id!!
        val foreign = milestone(other, "남의 것")
        val deleted = milestone(projectId, "삭제됨")
        milestoneService.deleteMilestone(deleted)
        val id = create(body())

        assertEquals(400, send(HttpMethod.POST, "/api/documents", body(milestoneId = foreign)).status)
        assertEquals(400, send(HttpMethod.POST, "/api/documents", body(milestoneId = deleted)).status)
        assertEquals(400, send(HttpMethod.PATCH, "/api/documents/$id", update(milestoneId = foreign, version = 0)).status)
        assertEquals(404, send(HttpMethod.POST, "/api/documents", body(labelIds = listOf(999999L))).status)
    }

    @Test
    @DisplayName("마일스톤을 삭제하면 문서는 남고 연결만 끊기며 version, updatedAt은 그대로다")
    fun `delete milestone`() {
        val milestone = milestone(projectId, "MVP")
        val kept = milestone(projectId, "유지")
        val id = create(body(milestoneId = milestone))
        val deletedDocument = create(body(milestoneId = milestone))
        create(body(milestoneId = kept))
        send(HttpMethod.DELETE, "/api/documents/$deletedDocument")
        val before = detail(id)
        assertEquals(listOf(id), ids(send(HttpMethod.GET, "/api/documents?projectId=$projectId&milestoneId=$milestone")))

        milestoneService.deleteMilestone(milestone)

        val after = detail(id)
        assertEquals(null, after.read<Any?>("$.data.milestoneId"))
        assertEquals(null, after.read<Any?>("$.data.milestoneTitle"))
        assertEquals(before.read<String>("$.data.updatedAt"), after.read<String>("$.data.updatedAt"))
        assertEquals(0L, after.long("$.data.version"))
        assertEquals(2, list().read<List<Any>>("$.data").size)
        // 삭제 상태였던 문서도 연결이 끊긴다
        assertEquals(null, jdbc.queryForObject("SELECT milestone_id FROM documents WHERE id = $deletedDocument", Long::class.javaObjectType))
    }

    @Test
    @DisplayName("라벨을 삭제하면 문서 응답에서 빠진다 (연결 행의 CASCADE 삭제는 PostgreSQL에서 확인)")
    fun `delete label`() {
        val removed = label("삭제할 라벨")
        val kept = label("남는 라벨")
        val id = create(body(labelIds = listOf(removed, kept)))

        labelService.deleteLabel(removed)

        assertEquals(listOf("남는 라벨"), detail(id).read<List<String>>("$.data.labels[*].name"))
        assertEquals(listOf("남는 라벨"), list().read<List<String>>("$.data[0].labels[*].name"))
    }

    @Test
    @DisplayName("프로젝트를 삭제하면 문서를 조회, 수정, 고정, 삭제, 복구할 수 없다")
    fun `delete project`() {
        val id = create(body())
        val deletedDocument = create(body())
        send(HttpMethod.DELETE, "/api/documents/$deletedDocument")

        projectService.deleteProject(projectId)

        assertEquals(404, send(HttpMethod.GET, "/api/documents?projectId=$projectId").status)
        assertEquals(404, send(HttpMethod.GET, "/api/documents/$id").status)
        assertEquals(404, send(HttpMethod.POST, "/api/documents", body()).status)
        assertEquals(404, send(HttpMethod.PATCH, "/api/documents/$id", update(version = 0)).status)
        assertEquals(404, send(HttpMethod.PUT, "/api/documents/$id/pin").status)
        assertEquals(404, send(HttpMethod.DELETE, "/api/documents/$id").status)
        assertEquals(404, send(HttpMethod.PATCH, "/api/documents/$deletedDocument/restore").status)
        // 404로 끝난 복구는 롤백된다
        assertEquals(1, jdbc.queryForObject(
            "SELECT COUNT(*) FROM documents WHERE id = $deletedDocument AND deleted_at IS NOT NULL", Int::class.javaObjectType))
    }

    // ---------- N+1, 인증 ----------

    @Test
    @DisplayName("목록 조회 쿼리 수는 문서, 라벨, 마일스톤 수와 무관하다")
    fun `list has no n plus one`() {
        create(body(milestoneId = milestone(projectId, "m0"), labelIds = listOf(label("l0"))))
        val single = queryCount { list() }

        (1..5).forEach {
            create(body(milestoneId = milestone(projectId, "m$it"), labelIds = listOf(label("a$it"), label("b$it"))))
        }
        val many = queryCount { list() }

        assertEquals(single, many)
        assertEquals(5L, many)
    }

    @Test
    @DisplayName("로그인하지 않으면 401, CSRF 토큰이 없으면 403")
    fun `security`() {
        val anonymous = mockMvc.perform(request(HttpMethod.GET, "/api/documents?projectId=$projectId")).andReturn()
        assertEquals(401, anonymous.response.status)

        val noCsrf = mockMvc.perform(
            request(HttpMethod.POST, "/api/documents").with(user("tester"))
                .contentType(MediaType.APPLICATION_JSON).content(body())
        ).andReturn()
        assertEquals(403, noCsrf.response.status)
    }

    // ---------- helpers ----------

    private class Result(val status: Int, val text: String) {
        fun <T> read(path: String): T = JsonPath.read(text, path)
        fun long(path: String): Long = read<Number>(path).toLong()
    }

    private fun send(method: HttpMethod, url: String, body: String? = null): Result {
        val builder = request(method, url).with(user("tester")).with(csrf())
        if (body != null) builder.contentType(MediaType.APPLICATION_JSON).content(body)
        val response = mockMvc.perform(builder).andReturn().response
        response.characterEncoding = "UTF-8"
        return Result(response.status, response.contentAsString)
    }

    private fun body(
        title: String = "문서",
        content: String = "본문",
        milestoneId: Long? = null,
        labelIds: List<Long> = emptyList(),
    ) = json.writeValueAsString(
        mapOf("projectId" to projectId, "title" to title, "content" to content, "milestoneId" to milestoneId, "labelIds" to labelIds)
    )

    private fun update(
        title: String = "문서",
        content: String = "본문",
        milestoneId: Long? = null,
        labelIds: List<Long> = emptyList(),
        version: Long,
    ) = json.writeValueAsString(
        mapOf("title" to title, "content" to content, "milestoneId" to milestoneId, "labelIds" to labelIds, "version" to version)
    )

    private fun create(body: String) = send(HttpMethod.POST, "/api/documents", body).long("$.data.id")
    private fun detail(id: Long) = send(HttpMethod.GET, "/api/documents/$id")
    private fun list() = send(HttpMethod.GET, "/api/documents?projectId=$projectId")
    private fun ids(result: Result) = result.read<List<Number>>("$.data[*].id").map { it.toLong() }
    private fun totalDocuments() =
        send(HttpMethod.GET, "/api/projects/$projectId").read<Int>("$.data.statistics.totalDocuments")

    private fun milestone(projectId: Long, title: String) =
        milestoneRepository.save(Milestone(projectId = projectId, title = title)).id!!

    private fun label(name: String) = labelRepository.save(Label(name = name, color = "#000000")).id!!

    private fun queryCount(block: () -> Unit): Long {
        val statistics = entityManagerFactory.unwrap(SessionFactory::class.java).statistics
        statistics.clear()
        block()
        return statistics.prepareStatementCount
    }
}
