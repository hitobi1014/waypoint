package com.pms.project.dto

import com.pms.common.constant.ValidationLimits.DESCRIPTION_MAX_LENGTH
import com.pms.project.ProjectStatus
import jakarta.validation.constraints.AssertTrue
import jakarta.validation.constraints.Size
import java.time.LocalDate

/**
 * Project 업데이트 요청 DTO (PATCH)
 *
 * 폼에서 전체 값을 전송하는 방식:
 * - name: 필수 (사용자가 폼에서 항상 볼 수 있음)
 * - 나머지: 선택적 (엔티티 자체가 nullable)
 * - 프론트엔드는 폼의 현재 상태를 모두 전송
 * - 백엔드는 받은 값으로 전체 업데이트
 * - JPA Dirty Checking이 실제 변경된 컬럼만 UPDATE
 */
data class UpdateProjectRequest(
    @field:Size(min = 1, max = 255, message = "프로젝트 이름은 1자 이상 255자 이하여야 합니다")
    val name: String,

    val startDate: LocalDate?,
    val dueDate: LocalDate?,

    @field:Size(max = DESCRIPTION_MAX_LENGTH, message = "설명은 ${DESCRIPTION_MAX_LENGTH}자 이하여야 합니다")
    val description: String?,

    val status: ProjectStatus,

    @field:Size(max = 500, message = "Repository URL은 500자 이하여야 합니다")
    val repoUrl: String?,

    @field:Size(max = 255, message = "Repository Owner는 255자 이하여야 합니다")
    val repoOwner: String?,

    @field:Size(max = 255, message = "Repository Name은 255자 이하여야 합니다")
    val repoName: String?
) {
    /**
     * 날짜 범위 검증
     */
    @AssertTrue(message = "시작일은 종료일보다 이전이어야 합니다")
    fun isDateRangeValid(): Boolean {
        if (startDate == null || dueDate == null) return true
        return !startDate.isAfter(dueDate)
    }
}
