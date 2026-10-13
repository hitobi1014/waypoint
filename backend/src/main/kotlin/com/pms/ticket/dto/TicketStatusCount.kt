package com.pms.ticket.dto

import com.pms.ticket.TicketStatus

data class TicketStatusCount(
    val status: TicketStatus,
    val count: Long
)

data class MilestoneTicketCount(
    val milestoneId: Long,
    val totalCount: Long,
    val doneCount: Long
)
