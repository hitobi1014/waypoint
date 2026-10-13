package com.pms.milestone.dto

/**
 * 프로젝트별 Milestone 개수 조회용 DTO
 */
data class ProjectMilestoneCount(
    val projectId: Long,
    val count: Long,
)