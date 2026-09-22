package com.pms.activitylog

import jakarta.persistence.*
import org.springframework.data.annotation.CreatedDate
import org.springframework.data.jpa.domain.support.AuditingEntityListener
import java.time.Instant

@Entity
@Table(name = "activity_logs")
@EntityListeners(AuditingEntityListener::class)
class ActivityLog(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(name = "ticket_id", nullable = false)
    val ticketId: Long,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    val type: ActivityLogType,

    @Column(columnDefinition = "TEXT")
    val content: String? = null,

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    var createdAt: Instant = Instant.now()
)