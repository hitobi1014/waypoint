package com.pms.ticket.dto

/**
 * 프로젝트별 Ticket 개수 조회용 DTO
 */
data class ProjectTicketCount(
    val projectId: Long,
    val count: Long
)
