package com.pms.ticket.dto.request

import com.fasterxml.jackson.annotation.JsonProperty
import java.time.LocalDate

data class UpdateDueDateRequest(
    // 키가 없으면 역직렬화 단계에서 변환x
    @param:JsonProperty("dueDate", required = true)
    val dueDate: LocalDate?,
)
