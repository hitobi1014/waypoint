package com.pms.label

import org.springframework.data.jpa.repository.JpaRepository

interface TicketLabelRepository : JpaRepository<TicketLabel, Long> {
    fun findByTicketId(ticketId: Long): List<TicketLabel>

    fun findByTicketIdIn(ticketIds: Collection<Long>): List<TicketLabel>
}