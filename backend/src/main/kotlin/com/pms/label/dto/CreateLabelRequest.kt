package com.pms.label.dto

import com.pms.label.Label
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size

data class CreateLabelRequest(
    @field:NotBlank(message = "라벨 이름은 필수입니다")
    @field:Size(max = 100, message = "라벨 이름은 100자를 초과할 수 없습니다.")
    val name: String,

    @field:NotBlank(message = "라벨 색상은 필수입니다")
    @field:Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "색상은 #RRGGBB 형식이어야 합니다.")
    val color: String,

    @field:Size(max = 255, message = "설명은 255자를 초과할 수 없습니다.")
    val description: String?,
) {
    fun toEntity(): Label {
        return Label(
            name = name,
            color = color,
            description = description,
        )
    }
}
