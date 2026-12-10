package com.pms.techstack.dto

import com.pms.techstack.TechCategory

data class TechStackSuggestionResponse(
    val name: String,
    val category: TechCategory,
)
