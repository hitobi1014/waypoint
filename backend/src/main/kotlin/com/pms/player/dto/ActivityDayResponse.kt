package com.pms.player.dto

import java.time.LocalDate

data class ActivityDayResponse(
    val date: LocalDate,
    val count: Int,
)
