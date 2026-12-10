package com.pms.document.dto

import java.time.Instant

/** 목록 조회용 컬럼 (본문을 읽지 않는다) */
data class DocumentSummary(
    val id: Long,
    val projectId: Long,
    val milestoneId: Long?,
    val title: String,
    val pinnedAt: Instant?,
    val updatedAt: Instant,
)
