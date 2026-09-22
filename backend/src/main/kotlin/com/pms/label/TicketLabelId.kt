package com.pms.label

import java.io.Serializable

data class TicketLabelId(
    val ticketId: Long = 0,
    val labelId: Long = 0
) : Serializable