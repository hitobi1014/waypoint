package com.pms.ticket

import com.pms.common.entity.BaseEntity
import com.pms.common.exception.BusinessException
import com.pms.common.exception.EntityNotFoundException
import com.pms.common.exception.ErrorCode
import com.pms.common.exception.InvalidInputException
import com.pms.label.Label
import com.pms.label.LabelRepository
import com.pms.label.TicketLabel
import com.pms.label.TicketLabelRepository
import com.pms.milestone.MilestoneRepository
import com.pms.milestone.fixture.MilestoneFixture
import com.pms.player.ExpService
import com.pms.project.ProjectRepository
import com.pms.project.fixture.ProjectFixture
import com.pms.ticket.dto.CreateTicketRequest
import com.pms.ticket.dto.SubtaskCount
import com.pms.ticket.dto.UpdateTicketRequest
import com.pms.ticket.dto.UpdateTicketStatusRequest
import com.pms.ticket.dto.request.UpdateDueDateRequest
import io.mockk.every
import io.mockk.impl.annotations.InjectMockKs
import io.mockk.impl.annotations.MockK
import io.mockk.junit5.MockKExtension
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.Optional

@ExtendWith(MockKExtension::class)
@DisplayName("TicketService 단위 테스트")
class TicketServiceTest {

    private companion object {
        const val USER_ID = 1L
    }

    @InjectMockKs
    private lateinit var ticketService: TicketService

    @MockK
    private lateinit var ticketRepository: TicketRepository

    @MockK
    private lateinit var projectRepository: ProjectRepository

    @MockK
    private lateinit var milestoneRepository: MilestoneRepository

    @MockK
    private lateinit var ticketLabelRepository: TicketLabelRepository

    @MockK
    private lateinit var labelRepository: LabelRepository

    @MockK(relaxUnitFun = true)
    private lateinit var expService: ExpService

    private val savedTicket = slot<Ticket>()
    private val savedTicketLabels = slot<Iterable<TicketLabel>>()
    private val deletedTicketLabels = slot<Iterable<TicketLabel>>()

    @BeforeEach
    fun setUp() {
        // 잠금 조회는 각 테스트가 정한 findById 결과를 그대로 돌려준다
        every { ticketRepository.findByIdForUpdate(any()) } answers { ticketRepository.findById(firstArg()).orElse(null) }
        every { projectRepository.findById(any()) } returns Optional.of(ProjectFixture.create())
        every { ticketRepository.findMaxPosition(any(), any()) } returns -1
        every { ticketRepository.save(capture(savedTicket)) } answers {
            val t = savedTicket.captured
            Ticket(
                id = 100L,
                projectId = t.projectId,
                milestoneId = t.milestoneId,
                title = t.title,
                description = t.description,
                status = t.status,
                priority = t.priority,
                dueDate = t.dueDate,
                estimatedHours = t.estimatedHours,
                externalRef = t.externalRef,
                position = t.position,
                parentTicketId = t.parentTicketId,
            ).withUpdatedAt()
        }
        every { ticketRepository.countSubtasksByParentIds(any()) } returns emptyList()
        every { ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(any()) } returns emptyList()
        every { ticketRepository.flush() } returns Unit
        every { labelRepository.findAllById(any<Iterable<Long>>()) } returns emptyList()
        every { ticketLabelRepository.saveAll(capture(savedTicketLabels)) } answers { savedTicketLabels.captured.toList() }
        every { ticketLabelRepository.deleteAll(capture(deletedTicketLabels)) } returns Unit
    }

    private fun request(
        projectId: Long = 1L,
        milestoneId: Long? = null,
        status: TicketStatus = TicketStatus.BACKLOG,
        dueDate: LocalDate? = null,
        labelIds: List<Long>? = null,
        parentTicketId: Long? = null,
    ) = CreateTicketRequest(
        projectId = projectId,
        milestoneId = milestoneId,
        title = "새 티켓",
        description = "티켓 설명",
        status = status,
        priority = TicketPriority.HIGH,
        dueDate = dueDate,
        estimatedHours = BigDecimal("2.50"),
        externalRef = "#12",
        labelIds = labelIds,
        parentTicketId = parentTicketId,
    )

    // ---------- 정상 생성 ----------

    @Test
    @DisplayName("createTicket - 요청 필드를 저장하고 응답으로 매핑 (마일스톤/라벨 없음)")
    fun `createTicket saves and maps all fields`() {
        // given
        val request = request(dueDate = LocalDate.of(2024, 5, 1))

        // when
        val response = ticketService.createTicket(request, USER_ID)

        // then - 저장된 Entity (dueDate 포함)
        assertEquals(1L, savedTicket.captured.projectId)
        assertEquals("새 티켓", savedTicket.captured.title)
        assertEquals(TicketPriority.HIGH, savedTicket.captured.priority)
        assertEquals(LocalDate.of(2024, 5, 1), savedTicket.captured.dueDate)
        assertEquals(BigDecimal("2.50"), savedTicket.captured.estimatedHours)
        assertEquals("#12", savedTicket.captured.externalRef)

        // then - 응답
        assertEquals(100L, response.id)
        assertEquals(LocalDate.of(2024, 5, 1), response.dueDate)
        assertEquals("#12", response.externalRef)
        assertTrue(response.labels.isEmpty())
        verify(exactly = 0) { milestoneRepository.findById(any()) }
    }

    @Test
    @DisplayName("createTicket - 같은 컬럼에 티켓이 없으면 position은 0")
    fun `createTicket position starts from zero`() {
        // given - findMaxPosition: 티켓 없으면 -1
        every { ticketRepository.findMaxPosition(1L, TicketStatus.BACKLOG) } returns -1

        // when
        val response = ticketService.createTicket(request(status = TicketStatus.BACKLOG), USER_ID)

        // then
        assertEquals(0, savedTicket.captured.position)
        assertEquals(0, response.position)
    }

    @Test
    @DisplayName("createTicket - 같은 프로젝트·상태 컬럼의 max position + 1")
    fun `createTicket position is max plus one in same column`() {
        // given
        every { ticketRepository.findMaxPosition(1L, TicketStatus.IN_PROGRESS) } returns 4

        // when
        val response = ticketService.createTicket(request(status = TicketStatus.IN_PROGRESS), USER_ID)

        // then
        assertEquals(5, savedTicket.captured.position)
        assertEquals(5, response.position)
        verify(exactly = 1) { ticketRepository.findMaxPosition(1L, TicketStatus.IN_PROGRESS) }
    }

    // ---------- 프로젝트 / 마일스톤 검증 ----------

    @Test
    @DisplayName("createTicket - 프로젝트가 없으면 EntityNotFoundException, 저장하지 않음")
    fun `createTicket throws when project not found`() {
        // given
        every { projectRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.createTicket(request(projectId = 999L), USER_ID)
        }
        assertEquals(ErrorCode.PROJECT_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketRepository.save(any()) }
    }

    @Test
    @DisplayName("createTicket - dueDate 없이 milestoneId만 있어도 마일스톤 존재를 검증")
    fun `createTicket throws when milestone not found even without dueDate`() {
        // given
        every { milestoneRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.createTicket(request(milestoneId = 999L, dueDate = null), USER_ID)
        }
        assertEquals(ErrorCode.MILESTONE_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketRepository.save(any()) }
    }

    @Test
    @DisplayName("createTicket - 다른 프로젝트의 마일스톤이면 InvalidInputException")
    fun `createTicket throws when milestone belongs to another project`() {
        // given - 마일스톤은 프로젝트 2 소속, 요청은 프로젝트 1
        every { milestoneRepository.findById(5L) } returns
                Optional.of(MilestoneFixture.create(id = 5L, projectId = 2L))

        // when & then
        assertThrows(InvalidInputException::class.java) {
            ticketService.createTicket(request(projectId = 1L, milestoneId = 5L), USER_ID)
        }
        verify(exactly = 0) { ticketRepository.save(any()) }
    }

    @Test
    @DisplayName("createTicket - dueDate가 마일스톤 기간을 벗어나면 InvalidInputException")
    fun `createTicket throws when dueDate out of milestone period`() {
        // given - 마일스톤 기간: 2024-01-01 ~ 2024-03-31
        every { milestoneRepository.findById(5L) } returns Optional.of(
            MilestoneFixture.create(
                id = 5L, projectId = 1L,
                startDate = LocalDate.of(2024, 1, 1), dueDate = LocalDate.of(2024, 3, 31),
            )
        )

        // when & then
        assertThrows(InvalidInputException::class.java) {
            ticketService.createTicket(request(milestoneId = 5L, dueDate = LocalDate.of(2024, 4, 1)), USER_ID)
        }
        verify(exactly = 0) { ticketRepository.save(any()) }
    }

    @Test
    @DisplayName("createTicket - dueDate가 마일스톤 기간 안이면 마일스톤과 함께 저장")
    fun `createTicket saves with milestone when dueDate within period`() {
        // given
        every { milestoneRepository.findById(5L) } returns Optional.of(
            MilestoneFixture.create(
                id = 5L, projectId = 1L,
                startDate = LocalDate.of(2024, 1, 1), dueDate = LocalDate.of(2024, 3, 31),
            )
        )

        // when
        val response = ticketService.createTicket(request(milestoneId = 5L, dueDate = LocalDate.of(2024, 3, 31)), USER_ID)

        // then
        assertEquals(5L, savedTicket.captured.milestoneId)
        assertEquals(5L, response.milestoneId)
    }

    @Test
    @DisplayName("createTicket - dueDate가 없으면 기간 검증 없이 마일스톤과 함께 저장")
    fun `createTicket saves with milestone when no dueDate`() {
        // given
        every { milestoneRepository.findById(5L) } returns
                Optional.of(MilestoneFixture.create(id = 5L, projectId = 1L))

        // when
        val response = ticketService.createTicket(request(milestoneId = 5L, dueDate = null), USER_ID)

        // then
        assertEquals(5L, response.milestoneId)
        assertNull(response.dueDate)
    }

    // ---------- 라벨 ----------

    @Test
    @DisplayName("createTicket - 라벨 ID로 티켓-라벨을 저장하고 응답에 라벨 포함")
    fun `createTicket saves ticket labels and returns labels`() {
        // given
        every { labelRepository.findAllById(any<Iterable<Long>>()) } returns listOf(
            Label(id = 1L, name = "bug", color = "#ff0000"),
            Label(id = 2L, name = "feature", color = "#00ff00"),
        )

        // when
        val response = ticketService.createTicket(request(labelIds = listOf(1L, 2L)), USER_ID)

        // then
        val saved = savedTicketLabels.captured.toList()
        assertEquals(listOf(100L, 100L), saved.map { it.ticketId })
        assertEquals(listOf(1L, 2L), saved.map { it.labelId })
        assertEquals(listOf(1L, 2L), response.labels.map { it.id })
        assertEquals(listOf("bug", "feature"), response.labels.map { it.name })
        assertEquals("#ff0000", response.labels[0].color)
    }

    @Test
    @DisplayName("createTicket - 중복된 라벨 ID는 한 번만 조회/저장")
    fun `createTicket removes duplicate label ids`() {
        // given
        val queriedIds = slot<Iterable<Long>>()
        every { labelRepository.findAllById(capture(queriedIds)) } returns listOf(
            Label(id = 1L, name = "bug", color = "#ff0000"),
        )

        // when
        val response = ticketService.createTicket(request(labelIds = listOf(1L, 1L, 1L)), USER_ID)

        // then
        assertEquals(listOf(1L), queriedIds.captured.toList())
        assertEquals(1, savedTicketLabels.captured.count())
        assertEquals(1, response.labels.size)
        verify(exactly = 1) { labelRepository.findAllById(any<Iterable<Long>>()) }
    }

    @Test
    @DisplayName("createTicket - 존재하지 않는 라벨이 있으면 EntityNotFoundException, 티켓도 저장하지 않음")
    fun `createTicket throws when label not found`() {
        // given - 1번만 존재, 2번은 없음
        every { labelRepository.findAllById(any<Iterable<Long>>()) } returns listOf(
            Label(id = 1L, name = "bug", color = "#ff0000"),
        )

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.createTicket(request(labelIds = listOf(1L, 2L)), USER_ID)
        }
        assertEquals(ErrorCode.LABEL_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketRepository.save(any()) }
        verify(exactly = 0) { ticketLabelRepository.saveAll(any<Iterable<TicketLabel>>()) }
    }

    @Test
    @DisplayName("createTicket - labelIds가 null이면 라벨 없이 생성")
    fun `createTicket with null labelIds`() {
        // when
        val response = ticketService.createTicket(request(labelIds = null), USER_ID)

        // then
        assertTrue(response.labels.isEmpty())
        assertEquals(0, savedTicketLabels.captured.count())
    }

    // ---------- getTickets ----------

    // BaseEntity.createdAt/updatedAt은 auditing이 채우는 lateinit이라 단위 테스트에서는 리플렉션으로 초기화한다
    private fun Ticket.withUpdatedAt(at: Instant = Instant.parse("2024-05-01T00:00:00Z")): Ticket = apply {
        listOf("createdAt", "updatedAt").forEach { name ->
            BaseEntity::class.java.getDeclaredField(name).apply {
                isAccessible = true
                set(this@withUpdatedAt, at)
            }
        }
    }

    @Test
    @DisplayName("getTickets - projectId가 있으면 프로젝트 존재 확인 후 해당 프로젝트 티켓만 조회")
    fun `getTickets with projectId returns project tickets`() {
        // given
        every { ticketRepository.findProjectsTickets(1L, null, null, false) } returns listOf(
            Ticket(id = 1L, projectId = 1L, title = "티켓 1", position = 0).withUpdatedAt(),
            Ticket(id = 2L, projectId = 1L, title = "티켓 2", status = TicketStatus.DONE, position = 1).withUpdatedAt(),
        )
        every { ticketLabelRepository.findByTicketIdIn(any()) } returns emptyList()
        every { projectRepository.findAllById(any<Iterable<Long>>()) } returns listOf(
            ProjectFixture.create(id = 1L, name = "프로젝트1"),
        )
        every { milestoneRepository.findAllById(any<Iterable<Long>>()) } returns emptyList()

        // when
        val result = ticketService.getTickets(1L, null, null, false)

        // then
        assertEquals(listOf(1L, 2L), result.map { it.id })
        assertEquals("티켓 1", result[0].title)
        assertEquals(TicketStatus.DONE, result[1].status)
        assertEquals("프로젝트1", result[0].projectName)
        verify(exactly = 1) { projectRepository.findById(1L) }
        verify(exactly = 0) { ticketRepository.findProjectsTickets(null, null, null, false) }
    }

    @Test
    @DisplayName("getTickets - projectId가 null이면 삭제되지 않은 프로젝트의 전체 티켓 조회")
    fun `getTickets without projectId returns all tickets`() {
        // given
        every { ticketRepository.findProjectsTickets(null, null, null, false) } returns listOf(
            Ticket(id = 1L, projectId = 1L, title = "프로젝트1 티켓").withUpdatedAt(),
            Ticket(id = 2L, projectId = 2L, title = "프로젝트2 티켓").withUpdatedAt(),
        )
        every { ticketLabelRepository.findByTicketIdIn(any()) } returns emptyList()
        every { projectRepository.findAllById(any<Iterable<Long>>()) } returns listOf(
            ProjectFixture.create(id = 1L, name = "프로젝트1"),
            ProjectFixture.create(id = 2L, name = "프로젝트2"),
        )
        every { milestoneRepository.findAllById(any<Iterable<Long>>()) } returns emptyList()

        // when
        val result = ticketService.getTickets(null, null, null, false)

        // then
        assertEquals(listOf(1L, 2L), result.map { it.projectId })
        assertEquals(listOf("프로젝트1", "프로젝트2"), result.map { it.projectName })
        verify(exactly = 1) { projectRepository.findAllById(any<Iterable<Long>>()) } // 프로젝트도 일괄 조회 1번
        verify(exactly = 0) { projectRepository.findById(any()) }
        verify(exactly = 1) { ticketRepository.findProjectsTickets(null, null, null, false) }
    }

    @Test
    @DisplayName("getTickets - 프로젝트가 없으면 EntityNotFoundException, 티켓을 조회하지 않음")
    fun `getTickets throws when project not found`() {
        // given
        every { projectRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.getTickets(999L, null, null, false)
        }
        assertEquals(ErrorCode.PROJECT_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketRepository.findProjectsTickets(any(), any(), any(), any()) }
    }

    @Test
    @DisplayName("getTickets - 티켓이 없으면 빈 리스트, 라벨/마일스톤을 조회하지 않음")
    fun `getTickets returns empty list`() {
        // given
        every { ticketRepository.findProjectsTickets(null, null, null, false) } returns emptyList()

        // when & then
        assertTrue(ticketService.getTickets(null, null, null, false).isEmpty())
        verify(exactly = 0) { ticketLabelRepository.findByTicketIdIn(any()) }
        verify(exactly = 0) { milestoneRepository.findAllById(any<Iterable<Long>>()) }
    }

    @Test
    @DisplayName("getTickets - 추가 필드(estimatedHours, updatedAt, labels, milestoneTitle)를 매핑하고 라벨은 이름순")
    fun `getTickets maps estimatedHours updatedAt labels and milestoneTitle`() {
        // given
        val updatedAt = Instant.parse("2024-06-01T12:00:00Z")
        every { ticketRepository.findProjectsTickets(null, null, null, false) } returns listOf(
            Ticket(id = 1L, projectId = 1L, milestoneId = 3L, title = "티켓 1", estimatedHours = BigDecimal("2.50"))
                .withUpdatedAt(updatedAt),
            Ticket(id = 2L, projectId = 1L, title = "티켓 2").withUpdatedAt(), // 라벨/마일스톤 없음
        )
        every { ticketLabelRepository.findByTicketIdIn(listOf(1L, 2L)) } returns listOf(
            TicketLabel(ticketId = 1L, labelId = 2L),
            TicketLabel(ticketId = 1L, labelId = 1L),
        )
        every { labelRepository.findAllById(any<Iterable<Long>>()) } returns listOf(
            Label(id = 2L, name = "feature", color = "#00ff00"),
            Label(id = 1L, name = "bug", color = "#ff0000"),
        )
        every { projectRepository.findAllById(listOf(1L)) } returns listOf(
            ProjectFixture.create(id = 1L, name = "프로젝트1"),
        )
        every { milestoneRepository.findAllById(listOf(3L)) } returns listOf(
            MilestoneFixture.create(id = 3L, title = "마일스톤 3"),
        )

        // when
        val result = ticketService.getTickets(null, null, null, false)

        // then - 라벨/마일스톤이 있는 티켓
        assertEquals("프로젝트1", result[0].projectName)
        assertEquals(BigDecimal("2.50"), result[0].estimatedHours)
        assertEquals(updatedAt, result[0].updatedAt)
        assertEquals(listOf("bug", "feature"), result[0].labels.map { it.name })
        assertEquals("마일스톤 3", result[0].milestoneTitle)

        // then - 라벨/마일스톤이 없는 티켓
        assertTrue(result[1].labels.isEmpty())
        assertNull(result[1].milestoneTitle)

        // then - 티켓 수와 무관하게 일괄 조회 1번씩
        verify(exactly = 1) { ticketLabelRepository.findByTicketIdIn(any()) }
        verify(exactly = 1) { labelRepository.findAllById(any<Iterable<Long>>()) }
        verify(exactly = 1) { milestoneRepository.findAllById(any<Iterable<Long>>()) }
        verify(exactly = 0) { ticketLabelRepository.findByTicketId(any()) }
    }

    @Test
    @DisplayName("getTickets - 삭제된 마일스톤(조회 안 됨)이면 milestoneId는 유지하고 milestoneTitle은 null")
    fun `getTickets returns null milestoneTitle when milestone not found`() {
        // given
        every { ticketRepository.findProjectsTickets(null, null, null, false) } returns listOf(
            Ticket(id = 1L, projectId = 1L, milestoneId = 3L, title = "티켓 1").withUpdatedAt(),
        )
        every { ticketLabelRepository.findByTicketIdIn(any()) } returns emptyList()
        every { projectRepository.findAllById(listOf(1L)) } returns listOf(ProjectFixture.create(id = 1L))
        every { milestoneRepository.findAllById(listOf(3L)) } returns emptyList()

        // when
        val result = ticketService.getTickets(null, null, null, false)

        // then
        assertEquals(3L, result[0].milestoneId)
        assertNull(result[0].milestoneTitle)
    }

    @Test
    @DisplayName("getTickets - 티켓의 프로젝트가 조회되지 않으면 PROJECT_NOT_FOUND")
    fun `getTickets throws when ticket project not found`() {
        // given
        every { ticketRepository.findProjectsTickets(null, null, null, false) } returns listOf(
            Ticket(id = 1L, projectId = 5L, title = "티켓 1").withUpdatedAt(),
        )
        every { ticketLabelRepository.findByTicketIdIn(any()) } returns emptyList()
        every { projectRepository.findAllById(any<Iterable<Long>>()) } returns emptyList()
        every { milestoneRepository.findAllById(any<Iterable<Long>>()) } returns emptyList()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.getTickets(null, null, null, false)
        }
        assertEquals(ErrorCode.PROJECT_NOT_FOUND, e.errorCode)
    }

    // ---------- getTicket ----------

    private fun ticket(
        id: Long = 7L,
        projectId: Long = 1L,
        status: TicketStatus = TicketStatus.IN_PROGRESS,
        parentTicketId: Long? = null,
        milestoneId: Long? = 3L,
    ) = Ticket(
        id = id,
        projectId = projectId,
        milestoneId = milestoneId,
        title = "상세 티켓",
        description = "상세 설명",
        status = status,
        priority = TicketPriority.HIGH,
        dueDate = LocalDate.of(2024, 5, 1),
        estimatedHours = BigDecimal("2.50"),
        externalRef = "#12",
        position = 4,
        parentTicketId = parentTicketId,
    ).withUpdatedAt()

    @Test
    @DisplayName("getTicket - 티켓과 라벨을 조회하고 라벨은 이름순으로 응답")
    fun `getTicket returns ticket with labels sorted by name`() {
        // given
        val queriedIds = slot<Iterable<Long>>()
        every { ticketRepository.findById(7L) } returns Optional.of(ticket())
        every { ticketLabelRepository.findByTicketId(7L) } returns listOf(
            TicketLabel(ticketId = 7L, labelId = 2L),
            TicketLabel(ticketId = 7L, labelId = 1L),
        )
        every { labelRepository.findAllById(capture(queriedIds)) } returns listOf(
            Label(id = 2L, name = "feature", color = "#00ff00", description = "기능"),
            Label(id = 1L, name = "bug", color = "#ff0000"),
        )

        // when
        val response = ticketService.getTicket(7L)

        // then - 티켓 필드
        assertEquals(7L, response.id)
        assertEquals(1L, response.projectId)
        assertEquals(3L, response.milestoneId)
        assertEquals("상세 티켓", response.title)
        assertEquals("상세 설명", response.description)
        assertEquals(TicketStatus.IN_PROGRESS, response.status)
        assertEquals(TicketPriority.HIGH, response.priority)
        assertEquals(LocalDate.of(2024, 5, 1), response.dueDate)
        assertEquals(BigDecimal("2.50"), response.estimatedHours)
        assertEquals("#12", response.externalRef)
        assertEquals(4, response.position)

        // then - 라벨 (ticket_labels의 labelId로 조회, 이름순 정렬)
        assertEquals(listOf(2L, 1L), queriedIds.captured.toList())
        assertEquals(listOf("bug", "feature"), response.labels.map { it.name })
        assertEquals(listOf(1L, 2L), response.labels.map { it.id })
        assertEquals("기능", response.labels[1].description)
    }

    @Test
    @DisplayName("getTicket - 라벨이 없으면 빈 라벨 리스트")
    fun `getTicket returns empty labels when ticket has no labels`() {
        // given
        every { ticketRepository.findById(7L) } returns Optional.of(ticket())
        every { ticketLabelRepository.findByTicketId(7L) } returns emptyList()

        // when
        val response = ticketService.getTicket(7L)

        // then
        assertTrue(response.labels.isEmpty())
        assertEquals(7L, response.id)
    }

    @Test
    @DisplayName("getTicket - 티켓이 없으면 EntityNotFoundException, 라벨을 조회하지 않음")
    fun `getTicket throws when ticket not found`() {
        // given
        every { ticketRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.getTicket(999L)
        }
        assertEquals(ErrorCode.TICKET_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketLabelRepository.findByTicketId(any()) }
    }

    @Test
    @DisplayName("getTicket - 티켓의 프로젝트가 삭제되었으면 EntityNotFoundException, 라벨을 조회하지 않음")
    fun `getTicket throws when project of ticket is deleted`() {
        // given
        every { ticketRepository.findById(7L) } returns Optional.of(ticket(projectId = 2L))
        every { projectRepository.findById(2L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.getTicket(7L)
        }
        assertEquals(ErrorCode.PROJECT_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketLabelRepository.findByTicketId(any()) }
    }

    // ---------- updateTicket ----------

    private fun updateRequest(
        milestoneId: Long? = null,
        status: TicketStatus = TicketStatus.IN_PROGRESS,
        dueDate: LocalDate? = null,
        labelIds: List<Long>? = null,
    ) = UpdateTicketRequest(
        milestoneId = milestoneId,
        title = "수정된 제목",
        description = "수정된 설명",
        status = status,
        priority = TicketPriority.LOW,
        dueDate = dueDate,
        estimatedHours = BigDecimal("5.00"),
        externalRef = "#99",
        labelIds = labelIds,
    )

    /** 기존 티켓(id=7, 프로젝트 1, IN_PROGRESS, position=4)과 기존 라벨 연결을 stub */
    private fun stubExisting(
        existing: Ticket = ticket(),
        savedLabelIds: List<Long> = emptyList(),
    ): Ticket {
        every { ticketRepository.findById(existing.id!!) } returns Optional.of(existing)
        every { ticketLabelRepository.findByTicketId(existing.id!!) } returns
            savedLabelIds.map { TicketLabel(ticketId = existing.id!!, labelId = it) }
        return existing
    }

    private fun label(id: Long, name: String) = Label(id = id, name = name, color = "#000000")

    @Test
    @DisplayName("updateTicket - 필드를 수정하고 응답으로 매핑 (상태 동일하면 position 유지)")
    fun `updateTicket updates fields and keeps position when status unchanged`() {
        // given
        val existing = stubExisting()

        // when
        val response = ticketService.updateTicket(7L, updateRequest(status = TicketStatus.IN_PROGRESS, dueDate = LocalDate.of(2024, 6, 1)), USER_ID)

        // then - Entity (Dirty Checking 대상)
        assertEquals("수정된 제목", existing.title)
        assertEquals("수정된 설명", existing.description)
        assertEquals(TicketPriority.LOW, existing.priority)
        assertNull(existing.milestoneId)
        assertEquals(LocalDate.of(2024, 6, 1), existing.dueDate)
        assertEquals(BigDecimal("5.00"), existing.estimatedHours)
        assertEquals("#99", existing.externalRef)
        assertEquals(4, existing.position)

        // then - 응답
        assertEquals(7L, response.id)
        assertEquals("수정된 제목", response.title)
        assertEquals(4, response.position)
        verify(exactly = 0) { ticketRepository.findMaxPosition(any(), any()) }
        verify(exactly = 0) { ticketRepository.save(any()) }
    }

    @Test
    @DisplayName("updateTicket - 상태가 바뀌면 티켓의 프로젝트 기준 새 컬럼의 맨 끝(max+1)으로 이동")
    fun `updateTicket moves to end of new column when status changed`() {
        // given
        val existing = stubExisting(ticket(projectId = 1L))
        every { ticketRepository.findMaxPosition(1L, TicketStatus.DONE) } returns 9

        // when
        val response = ticketService.updateTicket(7L, updateRequest(status = TicketStatus.DONE), USER_ID)

        // then
        assertEquals(TicketStatus.DONE, existing.status)
        assertEquals(10, existing.position)
        assertEquals(10, response.position)
        verify(exactly = 1) { ticketRepository.findMaxPosition(1L, TicketStatus.DONE) }
    }

    @Test
    @DisplayName("updateTicket - 새 컬럼이 비어 있으면 position은 0")
    fun `updateTicket position is zero when new column is empty`() {
        // given
        val existing = stubExisting()
        every { ticketRepository.findMaxPosition(1L, TicketStatus.REVIEW) } returns -1

        // when
        ticketService.updateTicket(7L, updateRequest(status = TicketStatus.REVIEW), USER_ID)

        // then
        assertEquals(0, existing.position)
    }

    // ----- 라벨 -----

    @Test
    @DisplayName("updateTicket - 요청 라벨과 기존 라벨의 차이만 반영 (추가 = 요청 - 기존, 삭제 = 기존 - 요청)")
    fun `updateTicket applies label diff`() {
        // given - 기존 {1,2,3}, 요청 {2,3,4}
        stubExisting(savedLabelIds = listOf(1L, 2L, 3L))
        every { labelRepository.findAllById(any<Iterable<Long>>()) } returns listOf(
            label(4L, "z-label"), label(2L, "b-label"), label(3L, "a-label"),
        )

        // when
        val response = ticketService.updateTicket(7L, updateRequest(labelIds = listOf(2L, 3L, 4L)), USER_ID)

        // then
        assertEquals(listOf(4L), savedTicketLabels.captured.map { it.labelId })
        assertEquals(listOf(1L), deletedTicketLabels.captured.map { it.labelId })
        assertTrue(savedTicketLabels.captured.all { it.ticketId == 7L })
        // 응답 라벨은 이름순
        assertEquals(listOf("a-label", "b-label", "z-label"), response.labels.map { it.name })
    }

    @Test
    @DisplayName("updateTicket - labelIds가 null이면 기존 라벨 전체 삭제")
    fun `updateTicket removes all labels when labelIds is null`() {
        // given
        stubExisting(savedLabelIds = listOf(1L, 2L))

        // when
        val response = ticketService.updateTicket(7L, updateRequest(labelIds = null), USER_ID)

        // then
        assertEquals(listOf(1L, 2L), deletedTicketLabels.captured.map { it.labelId })
        assertEquals(0, savedTicketLabels.captured.count())
        assertTrue(response.labels.isEmpty())
    }

    @Test
    @DisplayName("updateTicket - labelIds가 빈 리스트여도 기존 라벨 전체 삭제")
    fun `updateTicket removes all labels when labelIds is empty`() {
        // given
        stubExisting(savedLabelIds = listOf(1L))

        // when
        ticketService.updateTicket(7L, updateRequest(labelIds = emptyList()), USER_ID)

        // then
        assertEquals(listOf(1L), deletedTicketLabels.captured.map { it.labelId })
        assertEquals(0, savedTicketLabels.captured.count())
    }

    @Test
    @DisplayName("updateTicket - 요청 라벨이 기존과 같으면 추가/삭제 없음")
    fun `updateTicket does nothing for labels when same`() {
        // given
        stubExisting(savedLabelIds = listOf(1L, 2L))
        every { labelRepository.findAllById(any<Iterable<Long>>()) } returns listOf(label(1L, "a"), label(2L, "b"))

        // when
        val response = ticketService.updateTicket(7L, updateRequest(labelIds = listOf(2L, 1L)), USER_ID)

        // then
        assertEquals(0, deletedTicketLabels.captured.count())
        assertEquals(0, savedTicketLabels.captured.count())
        assertEquals(2, response.labels.size)
    }

    @Test
    @DisplayName("updateTicket - 요청 라벨의 중복 ID는 한 번만 추가")
    fun `updateTicket removes duplicate label ids`() {
        // given
        stubExisting(savedLabelIds = emptyList())
        every { labelRepository.findAllById(any<Iterable<Long>>()) } returns listOf(label(4L, "a"))

        // when
        ticketService.updateTicket(7L, updateRequest(labelIds = listOf(4L, 4L)), USER_ID)

        // then
        assertEquals(listOf(4L), savedTicketLabels.captured.map { it.labelId })
    }

    @Test
    @DisplayName("updateTicket - 존재하지 않는 라벨이 있으면 EntityNotFoundException, 아무것도 변경하지 않음")
    fun `updateTicket throws when label not found and changes nothing`() {
        // given
        val existing = stubExisting(savedLabelIds = listOf(1L))
        every { labelRepository.findAllById(any<Iterable<Long>>()) } returns listOf(label(1L, "a"))

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.updateTicket(7L, updateRequest(labelIds = listOf(1L, 2L)), USER_ID)
        }
        assertEquals(ErrorCode.LABEL_NOT_FOUND, e.errorCode)
        assertEquals("상세 티켓", existing.title)
        verify(exactly = 0) { ticketLabelRepository.deleteAll(any<Iterable<TicketLabel>>()) }
        verify(exactly = 0) { ticketLabelRepository.saveAll(any<Iterable<TicketLabel>>()) }
    }

    // ----- 티켓 / 프로젝트 / 마일스톤 검증 -----

    @Test
    @DisplayName("updateTicket - 티켓이 없으면 EntityNotFoundException")
    fun `updateTicket throws when ticket not found`() {
        // given
        every { ticketRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.updateTicket(999L, updateRequest(), USER_ID)
        }
        assertEquals(ErrorCode.TICKET_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketLabelRepository.findByTicketId(any()) }
    }

    @Test
    @DisplayName("updateTicket - 티켓의 프로젝트가 삭제되었으면 EntityNotFoundException")
    fun `updateTicket throws when project of ticket is deleted`() {
        // given
        stubExisting(ticket(projectId = 2L))
        every { projectRepository.findById(2L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.updateTicket(7L, updateRequest(), USER_ID)
        }
        assertEquals(ErrorCode.PROJECT_NOT_FOUND, e.errorCode)
    }

    @Test
    @DisplayName("updateTicket - 마일스톤이 없으면 EntityNotFoundException")
    fun `updateTicket throws when milestone not found`() {
        // given
        stubExisting()
        every { milestoneRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.updateTicket(7L, updateRequest(milestoneId = 999L), USER_ID)
        }
        assertEquals(ErrorCode.MILESTONE_NOT_FOUND, e.errorCode)
    }

    @Test
    @DisplayName("updateTicket - 티켓의 프로젝트와 다른 프로젝트의 마일스톤이면 InvalidInputException")
    fun `updateTicket throws when milestone belongs to another project`() {
        // given - 티켓은 프로젝트 1, 마일스톤은 프로젝트 2
        stubExisting(ticket(projectId = 1L))
        every { milestoneRepository.findById(5L) } returns
            Optional.of(MilestoneFixture.create(id = 5L, projectId = 2L))

        // when & then
        assertThrows(InvalidInputException::class.java) {
            ticketService.updateTicket(7L, updateRequest(milestoneId = 5L), USER_ID)
        }
    }

    @Test
    @DisplayName("updateTicket - dueDate가 마일스톤 기간을 벗어나면 InvalidInputException, 티켓은 변경되지 않음")
    fun `updateTicket throws when dueDate out of milestone period`() {
        // given - 마일스톤 기간: 2024-01-01 ~ 2024-03-31
        val existing = stubExisting()
        every { milestoneRepository.findById(5L) } returns Optional.of(
            MilestoneFixture.create(
                id = 5L, projectId = 1L,
                startDate = LocalDate.of(2024, 1, 1), dueDate = LocalDate.of(2024, 3, 31),
            )
        )

        // when & then
        assertThrows(InvalidInputException::class.java) {
            ticketService.updateTicket(7L, updateRequest(milestoneId = 5L, dueDate = LocalDate.of(2024, 4, 1)), USER_ID)
        }
        assertEquals("상세 티켓", existing.title)
    }

    @Test
    @DisplayName("updateTicket - 유효한 마일스톤으로 변경하고, null이면 마일스톤 해제")
    fun `updateTicket assigns and clears milestone`() {
        // given
        val existing = stubExisting()
        every { milestoneRepository.findById(5L) } returns
            Optional.of(MilestoneFixture.create(id = 5L, projectId = 1L))

        // when - 지정
        val assigned = ticketService.updateTicket(7L, updateRequest(milestoneId = 5L), USER_ID)

        // then
        assertEquals(5L, existing.milestoneId)
        assertEquals(5L, assigned.milestoneId)

        // when - 해제
        val cleared = ticketService.updateTicket(7L, updateRequest(milestoneId = null), USER_ID)

        // then
        assertNull(existing.milestoneId)
        assertNull(cleared.milestoneId)
    }

    // ---------- 티켓 삭제 ----------

    @Test
    @DisplayName("deleteTicket - 티켓을 삭제한다")
    fun `deleteTicket deletes ticket`() {
        // given
        val existing = stubExisting()
        every { ticketRepository.delete(any()) } returns Unit

        // when
        ticketService.deleteTicket(7L)

        // then
        verify(exactly = 1) { ticketRepository.delete(existing) }
    }

    @Test
    @DisplayName("deleteTicket - 티켓이 없으면 EntityNotFoundException, 삭제하지 않음")
    fun `deleteTicket throws when ticket not found`() {
        // given
        every { ticketRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.deleteTicket(999L)
        }
        assertEquals(ErrorCode.TICKET_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketRepository.delete(any()) }
    }

    @Test
    @DisplayName("deleteTicket - 티켓의 프로젝트가 삭제되었으면 EntityNotFoundException, 삭제하지 않음")
    fun `deleteTicket throws when project of ticket is deleted`() {
        // given
        stubExisting(ticket(projectId = 2L))
        every { projectRepository.findById(2L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.deleteTicket(7L)
        }
        assertEquals(ErrorCode.PROJECT_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketRepository.delete(any()) }
    }

    // ---------- 티켓 상태 변경 ----------

    @Test
    @DisplayName("updateTicketStatus - 티켓의 상태만 변경한다")
    fun `updateTicketStatus changes only status`() {
        // given
        val existing = stubExisting(ticket(status = TicketStatus.BACKLOG))
        val titleBefore = existing.title
        val priorityBefore = existing.priority

        // when
        ticketService.updateTicketStatus(7L, UpdateTicketStatusRequest(TicketStatus.REVIEW), USER_ID)

        // then
        assertEquals(TicketStatus.REVIEW, existing.status)
        assertEquals(titleBefore, existing.title)
        assertEquals(priorityBefore, existing.priority)
    }

    @Test
    @DisplayName("updateTicketStatus - 모든 TicketStatus 값으로 변경 가능")
    fun `updateTicketStatus accepts every status`() {
        TicketStatus.entries.forEach { target ->
            // given
            val existing = stubExisting(ticket(status = TicketStatus.BACKLOG))

            // when
            ticketService.updateTicketStatus(7L, UpdateTicketStatusRequest(target), USER_ID)

            // then
            assertEquals(target, existing.status)
        }
    }

    @Test
    @DisplayName("updateTicketStatus - 상태가 바뀌면 새 컬럼의 맨 끝(최대 position + 1)으로 이동")
    fun `updateTicketStatus moves ticket to end of new column`() {
        // given
        val existing = stubExisting(ticket(projectId = 1L, status = TicketStatus.TODO))
        every { ticketRepository.findMaxPosition(1L, TicketStatus.DONE) } returns 5

        // when
        ticketService.updateTicketStatus(7L, UpdateTicketStatusRequest(TicketStatus.DONE), USER_ID)

        // then
        assertEquals(TicketStatus.DONE, existing.status)
        assertEquals(6, existing.position)
    }

    @Test
    @DisplayName("updateTicketStatus - 새 컬럼이 비어있으면 position 0")
    fun `updateTicketStatus sets position 0 when new column is empty`() {
        // given
        val existing = stubExisting(ticket(status = TicketStatus.TODO))
        every { ticketRepository.findMaxPosition(any(), TicketStatus.DONE) } returns -1

        // when
        ticketService.updateTicketStatus(7L, UpdateTicketStatusRequest(TicketStatus.DONE), USER_ID)

        // then
        assertEquals(0, existing.position)
    }

    @Test
    @DisplayName("updateTicketStatus - 같은 상태면 position 유지, position 조회도 하지 않음")
    fun `updateTicketStatus keeps position when status unchanged`() {
        // given
        val existing = stubExisting(ticket(status = TicketStatus.TODO))
        val positionBefore = existing.position

        // when
        ticketService.updateTicketStatus(7L, UpdateTicketStatusRequest(TicketStatus.TODO), USER_ID)

        // then
        assertEquals(positionBefore, existing.position)
        verify(exactly = 0) { ticketRepository.findMaxPosition(any(), any()) }
    }

    @Test
    @DisplayName("updateTicketStatus - 티켓이 없으면 EntityNotFoundException")
    fun `updateTicketStatus throws when ticket not found`() {
        // given
        every { ticketRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.updateTicketStatus(999L, UpdateTicketStatusRequest(TicketStatus.DONE), USER_ID)
        }
        assertEquals(ErrorCode.TICKET_NOT_FOUND, e.errorCode)
    }

    @Test
    @DisplayName("updateTicketStatus - 티켓의 프로젝트가 삭제되었으면 EntityNotFoundException, 상태는 변경되지 않음")
    fun `updateTicketStatus throws when project of ticket is deleted`() {
        // given
        val existing = stubExisting(ticket(projectId = 2L, status = TicketStatus.TODO))
        every { projectRepository.findById(2L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.updateTicketStatus(7L, UpdateTicketStatusRequest(TicketStatus.DONE), USER_ID)
        }
        assertEquals(ErrorCode.PROJECT_NOT_FOUND, e.errorCode)
        assertEquals(TicketStatus.TODO, existing.status)
    }

    // ---------- 서브태스크 ----------

    @Test
    @DisplayName("createTicket - 서브태스크의 마일스톤이 null이면 부모 값으로 채우지 않고 null로 저장, position은 같은 부모의 서브태스크 맨 끝")
    fun `createTicket creates subtask without milestone even if parent has one`() {
        // given
        every { ticketRepository.findById(7L) } returns Optional.of(ticket(id = 7L, milestoneId = 5L))
        every { ticketRepository.findMaxSubtaskPosition(7L) } returns 2

        // when
        val response = ticketService.createTicket(request(milestoneId = null, parentTicketId = 7L), USER_ID)

        // then
        assertEquals(7L, savedTicket.captured.parentTicketId)
        assertNull(savedTicket.captured.milestoneId)
        assertNull(response.milestoneId)
        assertEquals(3, savedTicket.captured.position)
        assertEquals(7L, response.parentTicketId)
        assertEquals("상세 티켓", response.parentTicketTitle)
        assertTrue(response.subtasks.isEmpty())
        verify(exactly = 0) { ticketRepository.findMaxPosition(any(), any()) }
    }

    @Test
    @DisplayName("createTicket - 서브태스크는 부모와 다른 마일스톤도 요청 값 그대로 저장")
    fun `createTicket subtask uses requested milestone over parent milestone`() {
        // given
        every { ticketRepository.findById(7L) } returns Optional.of(ticket(id = 7L, milestoneId = 5L))
        every { ticketRepository.findMaxSubtaskPosition(7L) } returns -1
        every { milestoneRepository.findById(6L) } returns Optional.of(MilestoneFixture.create(id = 6L, projectId = 1L))

        // when
        ticketService.createTicket(request(milestoneId = 6L, parentTicketId = 7L), USER_ID)

        // then
        assertEquals(6L, savedTicket.captured.milestoneId)
        assertEquals(0, savedTicket.captured.position)
    }

    @Test
    @DisplayName("createTicket - 부모 티켓이 없으면 TICKET_NOT_FOUND")
    fun `createTicket throws when parent ticket not found`() {
        // given
        every { ticketRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.createTicket(request(parentTicketId = 999L), USER_ID)
        }
        assertEquals(ErrorCode.TICKET_NOT_FOUND, e.errorCode)
        verify(exactly = 0) { ticketRepository.save(any()) }
    }

    @Test
    @DisplayName("createTicket - 부모가 이미 서브태스크면 SUBTASK_DEPTH_EXCEEDED(400)")
    fun `createTicket throws when parent is already a subtask`() {
        // given
        every { ticketRepository.findById(8L) } returns Optional.of(ticket(id = 8L, parentTicketId = 7L))

        // when & then
        val e = assertThrows(BusinessException::class.java) {
            ticketService.createTicket(request(parentTicketId = 8L), USER_ID)
        }
        assertEquals(ErrorCode.SUBTASK_DEPTH_EXCEEDED, e.errorCode)
        verify(exactly = 0) { ticketRepository.save(any()) }
    }

    @Test
    @DisplayName("createTicket - 부모와 프로젝트가 다르면 INVALID_INPUT(400)")
    fun `createTicket throws when parent belongs to another project`() {
        // given - 요청 projectId=1, 부모는 프로젝트 2
        every { ticketRepository.findById(7L) } returns Optional.of(ticket(id = 7L, projectId = 2L))

        // when & then
        val e = assertThrows(InvalidInputException::class.java) {
            ticketService.createTicket(request(projectId = 1L, parentTicketId = 7L), USER_ID)
        }
        assertEquals(ErrorCode.INVALID_INPUT_VALUE, e.errorCode)
        verify(exactly = 0) { ticketRepository.save(any()) }
    }

    @Test
    @DisplayName("getTicket - 부모 티켓은 서브태스크 목록과 진행률(DONE 기준)을 포함")
    fun `getTicket returns subtasks and counts for parent ticket`() {
        // given
        every { ticketRepository.findById(7L) } returns Optional.of(ticket())
        every { ticketLabelRepository.findByTicketId(7L) } returns emptyList()
        every { ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(7L) } returns listOf(
            Ticket(id = 11L, projectId = 1L, title = "하위 1", status = TicketStatus.DONE, position = 0, parentTicketId = 7L),
            Ticket(id = 12L, projectId = 1L, title = "하위 2", status = TicketStatus.TODO, position = 1, parentTicketId = 7L),
        )

        // when
        val response = ticketService.getTicket(7L)

        // then
        assertNull(response.parentTicketId)
        assertNull(response.parentTicketTitle)
        assertEquals(listOf(11L, 12L), response.subtasks.map { it.id })
        assertEquals(2, response.subtaskCount)
        assertEquals(1, response.doneSubtaskCount)
    }

    @Test
    @DisplayName("getTicket - 서브태스크 상세는 parentTicketId/제목이 채워지고 subtasks는 빈 배열")
    fun `getTicket returns parent info and empty subtasks for subtask`() {
        // given
        every { ticketRepository.findById(11L) } returns Optional.of(ticket(id = 11L, parentTicketId = 7L))
        every { ticketRepository.findById(7L) } returns Optional.of(ticket(id = 7L))
        every { ticketLabelRepository.findByTicketId(11L) } returns emptyList()

        // when
        val response = ticketService.getTicket(11L)

        // then
        assertEquals(7L, response.parentTicketId)
        assertEquals("상세 티켓", response.parentTicketTitle)
        assertTrue(response.subtasks.isEmpty())
        assertEquals(0, response.subtaskCount)
        verify(exactly = 0) { ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(any()) }
    }

    @Test
    @DisplayName("getTickets - 목록 항목에 서브태스크 개수(전체/DONE)를 포함하고, 없으면 0")
    fun `getTickets maps subtask counts`() {
        // given
        every { ticketRepository.findProjectsTickets(1L, null, null, false) } returns listOf(
            Ticket(id = 1L, projectId = 1L, title = "부모").withUpdatedAt(),
            Ticket(id = 2L, projectId = 1L, title = "일반").withUpdatedAt(),
        )
        every { ticketRepository.countSubtasksByParentIds(listOf(1L, 2L)) } returns listOf(SubtaskCount(1L, 5L, 2L))
        every { ticketLabelRepository.findByTicketIdIn(any()) } returns emptyList()
        every { projectRepository.findAllById(any<Iterable<Long>>()) } returns listOf(ProjectFixture.create(id = 1L))
        every { milestoneRepository.findAllById(any<Iterable<Long>>()) } returns emptyList()

        // when
        val result = ticketService.getTickets(1L, null, null, false)

        // then
        assertEquals(5, result[0].subtaskCount)
        assertEquals(2, result[0].doneSubtaskCount)
        assertEquals(0, result[1].subtaskCount)
        assertEquals(0, result[1].doneSubtaskCount)
    }

    @Test
    @DisplayName("updateTicket - 서브태스크는 상태가 바뀌어도 position을 유지")
    fun `updateTicket keeps position when subtask status changes`() {
        // given
        val existing = stubExisting(ticket(id = 11L, status = TicketStatus.TODO, parentTicketId = 7L))
        every { ticketRepository.findById(7L) } returns Optional.of(ticket(id = 7L))

        // when
        ticketService.updateTicket(11L, updateRequest(status = TicketStatus.DONE), USER_ID)

        // then
        assertEquals(TicketStatus.DONE, existing.status)
        assertEquals(4, existing.position)
        verify(exactly = 0) { ticketRepository.findMaxPosition(any(), any()) }
    }

    @Test
    @DisplayName("updateStatus - 서브태스크는 상태가 바뀌어도 position을 유지")
    fun `updateTicketStatus keeps position for subtask`() {
        // given
        val existing = stubExisting(ticket(id = 11L, status = TicketStatus.TODO, parentTicketId = 7L))

        // when
        ticketService.updateTicketStatus(11L, UpdateTicketStatusRequest(TicketStatus.DONE), USER_ID)

        // then
        assertEquals(TicketStatus.DONE, existing.status)
        assertEquals(4, existing.position)
        verify(exactly = 0) { ticketRepository.findMaxPosition(any(), any()) }
    }

    @Test
    @DisplayName("updateTicket - 라벨만 바뀌어도 updatedAt을 갱신, 라벨 변화가 없으면 갱신하지 않음")
    fun `updateTicket touches updatedAt only when labels changed`() {
        // given - 기존 라벨 1, 요청 라벨 2 -> 라벨 변경
        val changed = stubExisting(ticket(id = 7L), savedLabelIds = listOf(1L))
        val before = changed.updatedAt
        every { labelRepository.findAllById(listOf(2L)) } returns listOf(label(2L, "feature"))

        // when
        ticketService.updateTicket(7L, updateRequest(status = TicketStatus.IN_PROGRESS, labelIds = listOf(2L)), USER_ID)

        // then
        assertTrue(changed.updatedAt.isAfter(before))
    }

    @Test
    @DisplayName("updateTicket - 라벨이 기존과 같으면 touch 하지 않음")
    fun `updateTicket does not touch updatedAt when labels unchanged`() {
        // given
        val existing = stubExisting(ticket(id = 7L), savedLabelIds = listOf(1L))
        val before = existing.updatedAt
        every { labelRepository.findAllById(listOf(1L)) } returns listOf(label(1L, "bug"))

        // when
        ticketService.updateTicket(7L, updateRequest(status = TicketStatus.IN_PROGRESS, labelIds = listOf(1L)), USER_ID)

        // then
        assertEquals(before, existing.updatedAt)
    }

    // ---------- getTickets: 기간 조회 / 서브태스크 포함 ----------

    @Test
    @DisplayName("getTickets - 날짜 범위와 includeSubtasks를 그대로 쿼리에 전달")
    fun `getTickets passes date range and includeSubtasks to repository`() {
        // given
        val from = LocalDate.of(2026, 11, 1)
        val to = LocalDate.of(2026, 12, 12)
        every { ticketRepository.findProjectsTickets(1L, from, to, true) } returns emptyList()

        // when
        val result = ticketService.getTickets(1L, from, to, true)

        // then
        assertTrue(result.isEmpty())
        verify(exactly = 1) { ticketRepository.findProjectsTickets(1L, from, to, true) }
    }

    @Test
    @DisplayName("getTickets - from == to(당일 조회)는 허용")
    fun `getTickets allows same day range`() {
        // given
        val day = LocalDate.of(2026, 11, 20)
        every { ticketRepository.findProjectsTickets(null, day, day, false) } returns emptyList()

        // when & then
        assertTrue(ticketService.getTickets(null, day, day, false).isEmpty())
    }

    @Test
    @DisplayName("getTickets - dueDateFrom, dueDateTo 중 하나만 있으면 INVALID_INPUT(400), 프로젝트/티켓 조회 없음")
    fun `getTickets throws when only one date param is given`() {
        val day = LocalDate.of(2026, 11, 20)

        listOf(day to null, null to day).forEach { (from, to) ->
            val e = assertThrows(InvalidInputException::class.java) {
                ticketService.getTickets(1L, from, to, false)
            }
            assertEquals(ErrorCode.INVALID_INPUT_VALUE, e.errorCode)
        }
        verify(exactly = 0) { projectRepository.findById(any()) }
        verify(exactly = 0) { ticketRepository.findProjectsTickets(any(), any(), any(), any()) }
    }

    @Test
    @DisplayName("getTickets - dueDateFrom이 dueDateTo보다 늦으면 INVALID_INPUT(400), 프로젝트/티켓 조회 없음")
    fun `getTickets throws when from is after to`() {
        // when & then
        val e = assertThrows(InvalidInputException::class.java) {
            ticketService.getTickets(1L, LocalDate.of(2026, 12, 2), LocalDate.of(2026, 12, 1), false)
        }
        assertEquals(ErrorCode.INVALID_INPUT_VALUE, e.errorCode)
        verify(exactly = 0) { projectRepository.findById(any()) }
        verify(exactly = 0) { ticketRepository.findProjectsTickets(any(), any(), any(), any()) }
    }

    @Test
    @DisplayName("getTickets - 서브태스크는 parentTicketId/부모 제목을 포함, 부모가 결과에 없으면 부모만 일괄 조회")
    fun `getTickets maps parent info for subtasks`() {
        // given - 서브태스크 11(부모 7은 결과에 없음), 서브태스크 12(부모 1은 결과에 있음), 일반 티켓 1
        every { ticketRepository.findProjectsTickets(1L, null, null, true) } returns listOf(
            Ticket(id = 1L, projectId = 1L, title = "일반 부모").withUpdatedAt(),
            Ticket(id = 11L, projectId = 1L, title = "하위 A", parentTicketId = 7L).withUpdatedAt(),
            Ticket(id = 12L, projectId = 1L, title = "하위 B", parentTicketId = 1L).withUpdatedAt(),
        )
        every { ticketRepository.findAllById(listOf(7L)) } returns listOf(
            Ticket(id = 7L, projectId = 1L, title = "결과 밖 부모").withUpdatedAt()
        )
        every { ticketLabelRepository.findByTicketIdIn(any()) } returns emptyList()
        every { projectRepository.findAllById(any<Iterable<Long>>()) } returns listOf(ProjectFixture.create(id = 1L))
        every { milestoneRepository.findAllById(any<Iterable<Long>>()) } returns emptyList()

        // when
        val result = ticketService.getTickets(1L, null, null, true)

        // then
        assertNull(result[0].parentTicketId)
        assertNull(result[0].parentTicketTitle)
        assertEquals(7L, result[1].parentTicketId)
        assertEquals("결과 밖 부모", result[1].parentTicketTitle)
        assertEquals(1L, result[2].parentTicketId)
        assertEquals("일반 부모", result[2].parentTicketTitle)
        verify(exactly = 1) { ticketRepository.findAllById(listOf(7L)) } // 결과에 있는 부모(1)는 조회하지 않음
    }

    @Test
    @DisplayName("getTickets - 서브태스크가 없으면 부모 조회 쿼리를 날리지 않음")
    fun `getTickets does not query parents when no subtasks`() {
        // given
        every { ticketRepository.findProjectsTickets(1L, null, null, false) } returns listOf(
            Ticket(id = 1L, projectId = 1L, title = "일반").withUpdatedAt(),
        )
        every { ticketLabelRepository.findByTicketIdIn(any()) } returns emptyList()
        every { projectRepository.findAllById(any<Iterable<Long>>()) } returns listOf(ProjectFixture.create(id = 1L))
        every { milestoneRepository.findAllById(any<Iterable<Long>>()) } returns emptyList()

        // when
        ticketService.getTickets(1L, null, null, false)

        // then
        verify(exactly = 0) { ticketRepository.findAllById(any<Iterable<Long>>()) }
    }

    // ---------- 마감일: 서브태스크 검증 / 자동 조정 / 마감일 변경 ----------

    // ticket()의 기본 마감일(2024-05-01)을 부모 마감일 기준으로 사용
    private val parentDue = LocalDate.of(2024, 5, 1)

    private fun subtask(id: Long, dueDate: LocalDate?) =
        Ticket(id = id, projectId = 1L, title = "하위 $id", dueDate = dueDate, parentTicketId = 7L).withUpdatedAt()

    /** 서브태스크(id=11)와 그 부모(id=7)를 stub */
    private fun stubSubtask(parent: Ticket = ticket(milestoneId = null)): Ticket {
        every { ticketRepository.findById(7L) } returns Optional.of(parent)
        return stubExisting(ticket(id = 11L, parentTicketId = 7L, milestoneId = null))
    }

    private fun assertDueDateAfterParent(block: () -> Unit) {
        val e = assertThrows(BusinessException::class.java) { block() }
        assertEquals(ErrorCode.SUBTASK_DUE_DATE_AFTER_PARENT, e.errorCode)
        assertEquals("서브태스크의 마감일은 부모 티켓의 마감일(2024-05-01)보다 늦을 수 없습니다", e.message)
    }

    @Test
    @DisplayName("createTicket - 서브태스크 마감일이 부모보다 늦으면 400, 저장하지 않음")
    fun `createTicket throws when subtask due date is after parent`() {
        every { ticketRepository.findById(7L) } returns Optional.of(ticket())

        assertDueDateAfterParent {
            ticketService.createTicket(request(parentTicketId = 7L, dueDate = parentDue.plusDays(1)), USER_ID)
        }
        verify(exactly = 0) { ticketRepository.save(any()) }
    }

    @Test
    @DisplayName("updateTicket - 서브태스크 마감일이 부모보다 늦으면 400, 티켓은 변경되지 않음")
    fun `updateTicket throws when subtask due date is after parent`() {
        val existing = stubSubtask()

        assertDueDateAfterParent {
            ticketService.updateTicket(11L, updateRequest(dueDate = parentDue.plusDays(1)), USER_ID)
        }
        assertEquals("상세 티켓", existing.title)
        assertEquals(parentDue, existing.dueDate)
    }

    @Test
    @DisplayName("updateTicketDueDate - 서브태스크 마감일이 부모보다 늦으면 400, 변경되지 않음")
    fun `updateTicketDueDate throws when subtask due date is after parent`() {
        val existing = stubSubtask()

        assertDueDateAfterParent {
            ticketService.updateTicketDueDate(11L, UpdateDueDateRequest(parentDue.plusDays(1)))
        }
        assertEquals(parentDue, existing.dueDate)
    }

    @Test
    @DisplayName("updateTicketDueDate - 서브태스크는 부모와 같은 날, 이전 날, null 모두 허용하고 자식을 조회하지 않음")
    fun `updateTicketDueDate allows subtask due date not after parent`() {
        val existing = stubSubtask()

        listOf(parentDue, parentDue.minusDays(1), null).forEach { target ->
            ticketService.updateTicketDueDate(11L, UpdateDueDateRequest(target))
            assertEquals(target, existing.dueDate)
        }
        verify(exactly = 0) { ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(any()) }
    }

    @Test
    @DisplayName("updateTicketDueDate - 부모 마감일이 없으면 서브태스크 마감일은 제한 없음")
    fun `updateTicketDueDate allows any date when parent has no due date`() {
        val existing = stubSubtask(parent = Ticket(id = 7L, projectId = 1L, title = "마감일 없는 부모"))

        ticketService.updateTicketDueDate(11L, UpdateDueDateRequest(LocalDate.of(2030, 1, 1)))

        assertEquals(LocalDate.of(2030, 1, 1), existing.dueDate)
    }

    @Test
    @DisplayName("updateTicketDueDate - 부모를 앞당기면 더 늦은 서브태스크만 새 마감일로 조정")
    fun `updateTicketDueDate clamps only later subtasks`() {
        val existing = stubExisting(ticket(milestoneId = null))
        val newDue = LocalDate.of(2024, 4, 20)
        val later = subtask(11L, parentDue)
        val same = subtask(12L, newDue)
        val earlier = subtask(13L, newDue.minusDays(5))
        val none = subtask(14L, null)
        every { ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(7L) } returns
            listOf(later, same, earlier, none)

        ticketService.updateTicketDueDate(7L, UpdateDueDateRequest(newDue))

        assertEquals(newDue, existing.dueDate)
        assertEquals(newDue, later.dueDate)
        assertEquals(newDue, same.dueDate)
        assertEquals(newDue.minusDays(5), earlier.dueDate)
        assertNull(none.dueDate)
    }

    @Test
    @DisplayName("updateTicketDueDate - 부모 마감일을 지우면 서브태스크는 조회/변경하지 않음")
    fun `updateTicketDueDate keeps subtasks when parent due date is cleared`() {
        val existing = stubExisting(ticket(milestoneId = null))

        ticketService.updateTicketDueDate(7L, UpdateDueDateRequest(null))

        assertNull(existing.dueDate)
        verify(exactly = 0) { ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(any()) }
    }

    @Test
    @DisplayName("updateTicket - 부모를 앞당기면 서브태스크를 조정하고 응답에도 반영")
    fun `updateTicket clamps later subtasks and reflects them in response`() {
        stubExisting(ticket(milestoneId = null))
        val newDue = LocalDate.of(2024, 4, 20)
        val later = subtask(11L, parentDue)
        every { ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(7L) } returns listOf(later)

        val response = ticketService.updateTicket(7L, updateRequest(dueDate = newDue), USER_ID)

        assertEquals(newDue, later.dueDate)
        assertEquals(listOf(newDue), response.subtasks.map { it.dueDate })
    }

    @Test
    @DisplayName("updateTicketDueDate - 삭제된 마일스톤(조회 안 됨)이면 검증을 건너뛰고 변경, milestoneId는 유지")
    fun `updateTicketDueDate skips validation for deleted milestone`() {
        val existing = stubExisting(ticket(milestoneId = 3L))
        every { milestoneRepository.findById(3L) } returns Optional.empty()

        ticketService.updateTicketDueDate(7L, UpdateDueDateRequest(LocalDate.of(2024, 6, 1)))

        assertEquals(LocalDate.of(2024, 6, 1), existing.dueDate)
        assertEquals(3L, existing.milestoneId)
    }

    @Test
    @DisplayName("updateTicketDueDate - 마일스톤 기간을 벗어나면 400, 티켓과 서브태스크 모두 변경되지 않음")
    fun `updateTicketDueDate throws when out of milestone period`() {
        val existing = stubExisting(ticket(milestoneId = 3L))
        every { milestoneRepository.findById(3L) } returns Optional.of(
            MilestoneFixture.create(
                id = 3L, projectId = 1L,
                startDate = LocalDate.of(2024, 4, 1), dueDate = LocalDate.of(2024, 5, 31),
            )
        )

        assertThrows(InvalidInputException::class.java) {
            ticketService.updateTicketDueDate(7L, UpdateDueDateRequest(LocalDate.of(2024, 3, 31)))
        }
        assertEquals(parentDue, existing.dueDate)
        verify(exactly = 0) { ticketRepository.findByParentTicketIdOrderByPositionAscIdAsc(any()) }
    }

    @Test
    @DisplayName("updateTicketDueDate - 티켓이 없으면 TICKET_NOT_FOUND")
    fun `updateTicketDueDate throws when ticket not found`() {
        every { ticketRepository.findById(999L) } returns Optional.empty()

        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.updateTicketDueDate(999L, UpdateDueDateRequest(parentDue))
        }
        assertEquals(ErrorCode.TICKET_NOT_FOUND, e.errorCode)
    }

    @Test
    @DisplayName("updateTicketDueDate - 티켓의 프로젝트가 삭제되었으면 PROJECT_NOT_FOUND, 변경되지 않음")
    fun `updateTicketDueDate throws when project of ticket is deleted`() {
        val existing = stubExisting(ticket(projectId = 2L))
        every { projectRepository.findById(2L) } returns Optional.empty()

        val e = assertThrows(EntityNotFoundException::class.java) {
            ticketService.updateTicketDueDate(7L, UpdateDueDateRequest(LocalDate.of(2024, 6, 1)))
        }
        assertEquals(ErrorCode.PROJECT_NOT_FOUND, e.errorCode)
        assertEquals(parentDue, existing.dueDate)
    }

    // ---------- getTickets: 부모 마감일 ----------

    @Test
    @DisplayName("getTickets - parentTicketDueDate는 서브태스크에만 부모 마감일로 채우고, 기간 밖 부모도 한 번에 조회")
    fun `getTickets maps parent due date for subtasks`() {
        // given - 부모 1(결과에 있음, 마감일 있음), 부모 7(기간 밖, 마감일 있음), 부모 8(기간 밖, 마감일 없음)
        val from = LocalDate.of(2026, 12, 1)
        val to = LocalDate.of(2026, 12, 5)
        val inRangeDue = LocalDate.of(2026, 12, 4)
        val outOfRangeDue = LocalDate.of(2026, 12, 10)
        fun item(id: Long, parentId: Long?, dueDate: LocalDate?) = Ticket(
            id = id, projectId = 1L, title = "티켓 $id", dueDate = dueDate, parentTicketId = parentId,
        ).withUpdatedAt()

        every { ticketRepository.findProjectsTickets(1L, from, to, true) } returns listOf(
            item(1L, null, inRangeDue),
            item(11L, 1L, from),
            item(12L, 7L, from),
            item(13L, 8L, from),
        )
        every { ticketRepository.findAllById(listOf(7L, 8L)) } returns listOf(
            item(7L, null, outOfRangeDue),
            item(8L, null, null),
        )
        every { ticketLabelRepository.findByTicketIdIn(any()) } returns emptyList()
        every { projectRepository.findAllById(any<Iterable<Long>>()) } returns listOf(ProjectFixture.create(id = 1L))
        every { milestoneRepository.findAllById(any<Iterable<Long>>()) } returns emptyList()

        // when
        val result = ticketService.getTickets(1L, from, to, true).associateBy { it.id }

        // then
        assertNull(result.getValue(1L).parentTicketDueDate)
        assertEquals(inRangeDue, result.getValue(11L).parentTicketDueDate)
        assertEquals(outOfRangeDue, result.getValue(12L).parentTicketDueDate)
        assertNull(result.getValue(13L).parentTicketDueDate)
        assertEquals("티켓 8", result.getValue(13L).parentTicketTitle)
        verify(exactly = 1) { ticketRepository.findAllById(any<Iterable<Long>>()) }
    }
}
