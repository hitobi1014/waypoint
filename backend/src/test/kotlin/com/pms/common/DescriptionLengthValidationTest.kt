package com.pms.common

import com.pms.common.constant.ValidationLimits.DESCRIPTION_MAX_LENGTH
import com.pms.milestone.dto.CreateMilestoneRequest
import com.pms.milestone.dto.UpdateMilestoneRequest
import com.pms.project.dto.CreateProjectRequest
import com.pms.project.dto.UpdateProjectRequest
import com.pms.ticket.dto.CreateTicketRequest
import com.pms.ticket.dto.UpdateTicketRequest
import jakarta.validation.Validation
import org.junit.jupiter.api.Test
import kotlin.test.assertEquals

class DescriptionLengthValidationTest {

    private val validator = Validation.buildDefaultValidatorFactory().validator

    private val requestTypes = listOf(
        CreateProjectRequest::class.java,
        UpdateProjectRequest::class.java,
        CreateTicketRequest::class.java,
        UpdateTicketRequest::class.java,
        CreateMilestoneRequest::class.java,
        UpdateMilestoneRequest::class.java,
    )

    @Test
    fun `설명은 최대 길이까지 허용한다`() {
        requestTypes.forEach {
            assertEquals(0, violationCount(it, "가".repeat(DESCRIPTION_MAX_LENGTH)), it.simpleName)
            assertEquals(0, violationCount(it, null), it.simpleName)
        }
    }

    @Test
    fun `설명이 최대 길이를 넘으면 거부한다`() {
        requestTypes.forEach {
            assertEquals(1, violationCount(it, "가".repeat(DESCRIPTION_MAX_LENGTH + 1)), it.simpleName)
        }
    }

    private fun violationCount(type: Class<*>, description: String?): Int =
        validator.validateValue(type, "description", description).size
}
