package com.pms.document.dto

import com.pms.label.dto.LabelResponse
import java.time.Instant

data class DocumentListResponse(
    val id: Long,
    val projectId: Long,
    val milestoneId: Long?,
    val milestoneTitle: String?,
    val title: String,
    val labels: List<LabelResponse>,
    val pinnedAt: Instant?,
    val updatedAt: Instant,
)

/** milestoneTitle이 없으면(삭제된 마일스톤) milestoneId도 내보내지 않는다 */
fun DocumentSummary.toListResponse(milestoneTitle: String?, labels: List<LabelResponse>) = DocumentListResponse(
    id = id,
    projectId = projectId,
    milestoneId = milestoneId.takeIf { milestoneTitle != null },
    milestoneTitle = milestoneTitle,
    title = title,
    labels = labels,
    pinnedAt = pinnedAt,
    updatedAt = updatedAt,
)
