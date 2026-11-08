package com.pms.label.dto

import com.pms.label.Label

data class LabelResponse(
    val id: Long,
    val name: String,
    val color: String,
    val description: String?,
)

fun Label.toLabelResponse() = LabelResponse(
    id = requireNotNull(id),
    name = name,
    color = color,
    description = description,
)
