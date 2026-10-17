package com.pms.milestone.dto

import com.pms.milestone.Milestone
import com.pms.milestone.MilestoneStatus
import java.time.LocalDate

data class MilestoneResponse(
    val id: Long,
    val projectId: Long,
    val title: String,
    val description: String?,
    val startDate: LocalDate?,
    val dueDate: LocalDate?,
    val status: MilestoneStatus
)

fun Milestone.toResponse(): MilestoneResponse {
    return MilestoneResponse(
        id = requireNotNull(id),
        projectId = projectId,
        title = title,
        description = description,
        startDate = startDate,
        dueDate = dueDate,
        status = status
    )
}


fun Milestone.toCreateResponse(): MilestoneResponse {
    return MilestoneResponse(
        id = requireNotNull(id),
        projectId = projectId,
        title = title,
        description = description,
        startDate = startDate,
        dueDate = dueDate,
        status = status
    )
}