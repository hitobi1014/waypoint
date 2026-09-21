package com.pms.label

import jakarta.persistence.*

@Entity
@Table(name = "ticket_labels")
@IdClass(TicketLabelId::class)
class TicketLabel(
    @Id
    @Column(name = "ticket_id")
    val ticketId: Long,

    @Id
    @Column(name = "label_id")
    val labelId: Long
)