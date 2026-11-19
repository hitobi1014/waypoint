package com.pms.ticket.dto

/**
 * 부모 티켓별 서브태스크 개수 (전체/DONE)
 */
data class SubtaskCount(
    val parentTicketId: Long,
    val totalCount: Long,
    val doneCount: Long,
)
