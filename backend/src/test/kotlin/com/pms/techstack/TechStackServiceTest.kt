package com.pms.techstack

import com.pms.common.exception.DuplicateResourceException
import com.pms.common.exception.ErrorCode
import com.pms.project.ProjectRepository
import com.pms.techstack.dto.CreateTechStackRequest
import io.mockk.every
import io.mockk.impl.annotations.InjectMockKs
import io.mockk.impl.annotations.MockK
import io.mockk.junit5.MockKExtension
import org.hibernate.exception.ConstraintViolationException
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertSame
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.springframework.dao.DataIntegrityViolationException
import java.sql.SQLException

@ExtendWith(MockKExtension::class)
@DisplayName("TechStackService 제약 위반 변환")
class TechStackServiceTest {

    @InjectMockKs private lateinit var service: TechStackService
    @MockK private lateinit var techStackRepository: TechStackRepository
    @MockK private lateinit var projectRepository: ProjectRepository

    private val request = CreateTechStackRequest(1L, TechCategory.ETC, "React", null, null)

    /** 사전 검사는 통과했는데 저장 시점에 DB 제약에 걸리는 상황 (동시 요청) */
    private fun stubViolation(constraintName: String): DataIntegrityViolationException {
        every { projectRepository.existsById(1L) } returns true
        every { techStackRepository.existsName(1L, "React", 0) } returns false
        val violation = DataIntegrityViolationException(
            "violation",
            ConstraintViolationException("violation", SQLException(), constraintName),
        )
        every { techStackRepository.saveAndFlush(any<TechStack>()) } throws violation
        return violation
    }

    @Test
    @DisplayName("이름 유니크 인덱스 위반은 TECH_STACK_DUPLICATE")
    fun `name index violation becomes duplicate`() {
        stubViolation("uk_project_tech_stacks_project_name")

        val e = assertThrows(DuplicateResourceException::class.java) { service.createTechStack(request) }

        assertEquals(ErrorCode.TECH_STACK_DUPLICATE, e.errorCode)
    }

    @Test
    @DisplayName("다른 제약 위반은 그대로 던진다")
    fun `other violation is rethrown`() {
        val violation = stubViolation("fk_project_tech_stacks_project")

        val e = assertThrows(DataIntegrityViolationException::class.java) { service.createTechStack(request) }

        assertSame(violation, e)
    }
}
