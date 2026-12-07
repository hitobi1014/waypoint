package com.pms.milestone.dto

import com.pms.common.constant.ValidationLimits.DESCRIPTION_MAX_LENGTH
import com.pms.milestone.MilestoneStatus
import jakarta.validation.constraints.AssertTrue
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.time.LocalDate

/**
 * Milestone 수정 요청 DTO (PATCH)
 *
 * 폼의 현재 상태를 모두 전송하고, 받은 값으로 전체 업데이트한다. (projectId는 변경 불가)
 */
data class UpdateMilestoneRequest(
    @field:NotBlank(message = "마일스톤 제목은 필수입니다")
    @field:Size(max = 100, message = "마일스톤 제목은 100자를 초과할 수 없습니다.")
    val title: String,

    @field:Size(max = DESCRIPTION_MAX_LENGTH, message = "설명은 ${DESCRIPTION_MAX_LENGTH}자를 초과할 수 없습니다.")
    val description: String?,

    val startDate: LocalDate?,
    val dueDate: LocalDate?,

    val status: MilestoneStatus,
) {
    @AssertTrue(message = "시작일은 종료일보다 이전이거나 같아야 합니다")
    fun isDateRangeValid(): Boolean {
        if (startDate == null || dueDate == null) return true
        return !startDate.isAfter(dueDate)
    }
}
