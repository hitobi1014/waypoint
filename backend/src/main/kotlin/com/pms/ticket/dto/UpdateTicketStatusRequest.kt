package com.pms.ticket.dto

import com.pms.ticket.TicketStatus

data class UpdateTicketStatusRequest(
    val status: TicketStatus,
)
