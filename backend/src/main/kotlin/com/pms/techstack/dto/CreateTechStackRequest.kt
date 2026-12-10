package com.pms.techstack.dto

import com.pms.common.constant.ValidationLimits.TECH_STACK_DESCRIPTION_MAX_LENGTH
import com.pms.common.constant.ValidationLimits.TECH_STACK_NAME_MAX_LENGTH
import com.pms.common.constant.ValidationLimits.TECH_STACK_VERSION_MAX_LENGTH
import com.pms.common.constant.ValidationMessages
import com.pms.techstack.TechCategory
import com.pms.techstack.TechStack
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.Size

/** 문자열은 받을 때 앞뒤 공백을 제거하므로, 검증은 제거한 값에 적용된다 */
class CreateTechStackRequest(
    @field:Positive(message = ValidationMessages.PROJECT_ID_POSITIVE)
    val projectId: Long,
    val category: TechCategory,
    name: String,
    version: String?,
    description: String?,
) {
    @field:NotBlank(message = "이름은 필수입니다.")
    @field:Size(max = TECH_STACK_NAME_MAX_LENGTH, message = "이름은 ${TECH_STACK_NAME_MAX_LENGTH}자를 초과할 수 없습니다.")
    val name: String = name.trim()

    @field:Size(max = TECH_STACK_VERSION_MAX_LENGTH, message = "버전은 ${TECH_STACK_VERSION_MAX_LENGTH}자를 초과할 수 없습니다.")
    val version: String? = version?.trim()?.ifEmpty { null }

    @field:Size(max = TECH_STACK_DESCRIPTION_MAX_LENGTH, message = "설명은 ${TECH_STACK_DESCRIPTION_MAX_LENGTH}자를 초과할 수 없습니다.")
    val description: String? = description?.trim()?.ifEmpty { null }

    fun toEntity() = TechStack(
        projectId = projectId,
        category = category,
        name = name,
        version = version,
        description = description,
    )
}
