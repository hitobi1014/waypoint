package com.pms.label

import org.springframework.data.jpa.repository.JpaRepository

interface TicketLabelRepository : JpaRepository<TicketLabel, Long>