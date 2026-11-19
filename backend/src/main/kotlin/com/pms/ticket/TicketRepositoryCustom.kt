package com.pms.ticket

import java.time.LocalDate

interface TicketRepositoryCustom {
    fun findProjectsTickets(
        projectId: Long?,
        dueDateFrom: LocalDate?,
        dueDateTo: LocalDate?,
        includeSubtasks: Boolean,
    ): List<Ticket>
}