package com.pms.milestone.dto

import com.pms.common.constant.ValidationLimits.DESCRIPTION_MAX_LENGTH
import com.pms.milestone.Milestone
import com.pms.milestone.MilestoneStatus
import jakarta.validation.constraints.AssertTrue
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.Size
import java.time.LocalDate

data class CreateMilestoneRequest(
    @field:Positive(message = "프로젝트ID는 1 이상이어야 합니다.")
    val projectId: Long,

    @field:NotBlank(message = "마일스톤 제목은 필수입니다")
    @field:Size(max = 100, message = "마일스톤 제목은 100자를 초과할 수 없습니다.")
    val title: String,

    @field:Size(max = DESCRIPTION_MAX_LENGTH, message = "설명은 ${DESCRIPTION_MAX_LENGTH}자를 초과할 수 없습니다.")
    val description: String?,

    val startDate: LocalDate?,
    val dueDate: LocalDate?,
) {
    @AssertTrue(message = "시작일은 종료일보다 이전이거나 같아야 합니다")
    fun isDateRangeValid(): Boolean {
        if (startDate == null || dueDate == null) return true
        return !startDate.isAfter(dueDate)
    }

    fun toEntity(): Milestone {
        return Milestone(
            projectId = projectId,
            title = title,
            description = description,
            startDate = startDate,
            dueDate = dueDate,
            status = MilestoneStatus.PLANNED,
        )
    }
}
