package com.pms.ticket.dto

/**
 * 프로젝트별 진행률 조회용 DTO
 */
data class ProjectProgress(
    val projectId: Long,
    val progress: Int  // 0-100
)
