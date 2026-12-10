package com.pms.document.dto

import com.pms.document.Document
import com.pms.label.dto.LabelResponse
import java.time.Instant

data class DocumentResponse(
    val id: Long,
    val projectId: Long,
    val milestoneId: Long?,
    val milestoneTitle: String?,
    val title: String,
    val labels: List<LabelResponse>,
    val pinnedAt: Instant?,
    val updatedAt: Instant,
    val content: String,
    val createdAt: Instant,
    val version: Long,
)

fun Document.toResponse(milestoneTitle: String?, labels: List<LabelResponse>) = DocumentResponse(
    id = requireNotNull(id),
    projectId = projectId,
    milestoneId = milestoneId.takeIf { milestoneTitle != null },
    milestoneTitle = milestoneTitle,
    title = title,
    labels = labels,
    pinnedAt = pinnedAt,
    updatedAt = updatedAt,
    content = content,
    createdAt = createdAt,
    version = version,
)
