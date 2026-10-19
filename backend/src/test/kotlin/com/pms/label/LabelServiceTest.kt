package com.pms.label

import com.pms.common.exception.DuplicateResourceException
import com.pms.common.exception.EntityNotFoundException
import com.pms.common.exception.ErrorCode
import com.pms.label.dto.CreateLabelRequest
import com.pms.label.dto.UpdateLabelRequest
import io.mockk.every
import io.mockk.impl.annotations.InjectMockKs
import io.mockk.impl.annotations.MockK
import io.mockk.junit5.MockKExtension
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.springframework.data.domain.Sort
import java.util.Optional

@ExtendWith(MockKExtension::class)
@DisplayName("LabelService 단위 테스트")
class LabelServiceTest {

    @InjectMockKs
    private lateinit var labelService: LabelService

    @MockK
    private lateinit var labelRepository: LabelRepository

    // ---------- getLabels ----------

    @Test
    @DisplayName("getLabels - 이름 오름차순으로 조회하고 응답으로 매핑")
    fun `getLabels returns labels sorted by name`() {
        // given
        val sort = slot<Sort>()
        every { labelRepository.findAll(capture(sort)) } returns listOf(
            Label(id = 1L, name = "bug", color = "#ff0000", description = "버그"),
            Label(id = 2L, name = "feature", color = "#00ff00"),
        )

        // when
        val result = labelService.getLabels()

        // then
        assertEquals(Sort.by(Sort.Direction.ASC, "name"), sort.captured)
        assertEquals(listOf(1L, 2L), result.map { it.id })
        assertEquals("버그", result[0].description)
        assertNull(result[1].description)
    }

    @Test
    @DisplayName("getLabels - 라벨이 없으면 빈 리스트")
    fun `getLabels returns empty list`() {
        every { labelRepository.findAll(any<Sort>()) } returns emptyList()

        assertTrue(labelService.getLabels().isEmpty())
    }

    // ---------- createLabel ----------

    @Test
    @DisplayName("createLabel - 저장 후 응답으로 매핑 (description 포함)")
    fun `createLabel saves and maps`() {
        // given
        val saved = slot<Label>()
        every { labelRepository.existsByName("버그") } returns false
        every { labelRepository.save(capture(saved)) } answers {
            Label(id = 10L, name = saved.captured.name, color = saved.captured.color, description = saved.captured.description)
        }

        // when
        val response = labelService.createLabel(CreateLabelRequest("버그", "#FF0000", "버그 라벨"))

        // then
        assertEquals("버그", saved.captured.name)
        assertEquals("#FF0000", saved.captured.color)
        assertEquals("버그 라벨", saved.captured.description)
        assertEquals(10L, response.id)
        assertEquals("버그 라벨", response.description)
    }

    @Test
    @DisplayName("createLabel - description이 빈 문자열이면 그대로 저장")
    fun `createLabel keeps empty description as is`() {
        // given
        val saved = slot<Label>()
        every { labelRepository.existsByName(any()) } returns false
        every { labelRepository.save(capture(saved)) } answers {
            Label(id = 1L, name = saved.captured.name, color = saved.captured.color, description = saved.captured.description)
        }

        // when
        val response = labelService.createLabel(CreateLabelRequest("a", "#000000", ""))

        // then
        assertEquals("", saved.captured.description)
        assertEquals("", response.description)
    }

    @Test
    @DisplayName("createLabel - 이름이 중복이면 DuplicateResourceException, 저장하지 않음")
    fun `createLabel throws when name duplicated`() {
        // given
        every { labelRepository.existsByName("bug") } returns true

        // when & then
        val e = assertThrows(DuplicateResourceException::class.java) {
            labelService.createLabel(CreateLabelRequest("bug", "#ff0000", null))
        }
        assertEquals(ErrorCode.LABEL_NAME_DUPLICATE, e.errorCode)
        verify(exactly = 0) { labelRepository.save(any()) }
    }

    // ---------- updateLabel ----------

    @Test
    @DisplayName("updateLabel - 이름/색상/설명을 모두 수정")
    fun `updateLabel updates all fields`() {
        // given
        val label = Label(id = 5L, name = "bug", color = "#ff0000", description = "이전")
        every { labelRepository.findById(5L) } returns Optional.of(label)
        every { labelRepository.existsByNameAndIdNot("버그", 5L) } returns false

        // when
        val response = labelService.updateLabel(5L, UpdateLabelRequest("버그", "#00ff00", "수정됨"))

        // then
        assertEquals("버그", response.name)
        assertEquals("#00ff00", response.color)
        assertEquals("수정됨", response.description)
        verify(exactly = 0) { labelRepository.save(any()) }
    }

    @Test
    @DisplayName("updateLabel - description을 null로 비울 수 있음")
    fun `updateLabel clears description`() {
        // given
        val label = Label(id = 5L, name = "bug", color = "#ff0000", description = "이전")
        every { labelRepository.findById(5L) } returns Optional.of(label)
        every { labelRepository.existsByNameAndIdNot(any(), any()) } returns false

        // when
        val response = labelService.updateLabel(5L, UpdateLabelRequest("bug", "#ff0000", null))

        // then
        assertNull(response.description)
    }

    @Test
    @DisplayName("updateLabel - 라벨이 없으면 EntityNotFoundException")
    fun `updateLabel throws when label not found`() {
        // given
        every { labelRepository.findById(999L) } returns Optional.empty()

        // when & then
        val e = assertThrows(EntityNotFoundException::class.java) {
            labelService.updateLabel(999L, UpdateLabelRequest("a", "#000000", null))
        }
        assertEquals(ErrorCode.LABEL_NOT_FOUND, e.errorCode)
    }

    @Test
    @DisplayName("updateLabel - 다른 라벨과 이름이 겹치면 DuplicateResourceException, 값은 바뀌지 않음")
    fun `updateLabel throws when name duplicated by another label`() {
        // given
        val label = Label(id = 5L, name = "bug", color = "#ff0000")
        every { labelRepository.findById(5L) } returns Optional.of(label)
        every { labelRepository.existsByNameAndIdNot("feature", 5L) } returns true

        // when & then
        assertThrows(DuplicateResourceException::class.java) {
            labelService.updateLabel(5L, UpdateLabelRequest("feature", "#00ff00", null))
        }
        assertEquals("bug", label.name)
    }

    // ---------- deleteLabel ----------

    @Test
    @DisplayName("deleteLabel - 라벨이 있으면 삭제")
    fun `deleteLabel deletes found label`() {
        // given
        val label = Label(id = 5L, name = "bug", color = "#ff0000")
        every { labelRepository.findById(5L) } returns Optional.of(label)
        every { labelRepository.delete(label) } returns Unit

        // when
        labelService.deleteLabel(5L)

        // then
        verify(exactly = 1) { labelRepository.delete(label) }
    }

    @Test
    @DisplayName("deleteLabel - 라벨이 없으면 EntityNotFoundException, 삭제하지 않음")
    fun `deleteLabel throws when label not found`() {
        // given
        every { labelRepository.findById(999L) } returns Optional.empty()

        // when & then
        assertThrows(EntityNotFoundException::class.java) {
            labelService.deleteLabel(999L)
        }
        verify(exactly = 0) { labelRepository.delete(any()) }
    }
}
