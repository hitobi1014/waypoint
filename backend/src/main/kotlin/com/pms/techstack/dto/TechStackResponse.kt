package com.pms.techstack.dto

import com.pms.techstack.TechCategory
import com.pms.techstack.TechStack

data class TechStackResponse(
    val id: Long,
    val projectId: Long,
    val category: TechCategory,
    val name: String,
    val version: String?,
    val description: String?,
)

fun TechStack.toResponse() = TechStackResponse(
    id = requireNotNull(id),
    projectId = projectId,
    category = category,
    name = name,
    version = version,
    description = description,
)
