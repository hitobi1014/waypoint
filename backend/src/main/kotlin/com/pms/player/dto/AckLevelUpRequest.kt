package com.pms.player.dto

import jakarta.validation.constraints.Positive

data class AckLevelUpRequest(
    @field:Positive(message = "레벨은 1 이상이어야 합니다")
    val level: Int,
)
