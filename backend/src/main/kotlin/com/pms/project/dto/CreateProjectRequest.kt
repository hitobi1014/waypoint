package com.pms.project.dto

import com.pms.common.constant.ValidationLimits.DESCRIPTION_MAX_LENGTH
import com.pms.project.Project
import com.pms.project.ProjectStatus
import jakarta.validation.constraints.AssertTrue
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.time.LocalDate

data class CreateProjectRequest(
    @field:NotBlank(message = "프로젝트 이름은 필수입니다")
    @field:Size(max = 255, message = "프로젝트 이름은 255자를 초과할 수 없습니다.")
    val name: String,

    val startDate: LocalDate?,
    val dueDate: LocalDate?,

    @field:Size(max = DESCRIPTION_MAX_LENGTH, message = "설명은 ${DESCRIPTION_MAX_LENGTH}자를 초과할 수 없습니다.")
    val description: String?,

    val status: ProjectStatus?,

    @field:Size(max = 500, message = "Repository URL은 500자를 초과할 수 없습니다.")
    var repoUrl: String?,

    @field:Size(max = 255, message = "Repository Owner는 255자를 초과할 수 없습니다.")
    var repoOwner: String?,

    @field:Size(max = 255, message = "Repository Name은 255자를 초과할 수 없습니다.")
    var repoName: String?,
) {
    @AssertTrue(message = "시작일은 종료일보다 이전이어야 합니다")
    fun isDateRangeValid(): Boolean {
        if (startDate == null || dueDate == null) return true
        return !startDate.isAfter(dueDate)
    }

    fun toEntity(): Project = Project(
        name = name,
        startDate = startDate,
        dueDate = dueDate,
        description = description,
        status = status ?: ProjectStatus.PLANNING,
        repoUrl = repoUrl,
        repoOwner = repoOwner,
        repoName = repoName
    )
}

