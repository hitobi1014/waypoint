package com.pms.player

import com.pms.ticket.TicketPriority
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import jakarta.persistence.UniqueConstraint
import org.hibernate.annotations.ColumnDefault
import java.time.Instant

/**
 * EXP 지급 이력. 대상 하나당 1건이며, 완료 취소는 삭제가 아니라 [revokedAt] 기록이다.
 * 금액, 제목, 최초 지급 시각은 지급 시점의 값으로 고정한다 (val).
 */
@Entity
@Table(
    name = "exp_events",
    uniqueConstraints = [UniqueConstraint(name = "uk_exp_events_source", columnNames = ["source_type", "source_id"])],
)
class ExpEvent(
    @Column(name = "user_id", nullable = false, updatable = false)
    val userId: Long,

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, updatable = false, length = 20)
    val sourceType: ExpSourceType,

    @Column(name = "source_id", nullable = false, updatable = false)
    val sourceId: Long,

    @Column(nullable = false, updatable = false)
    val title: String,

    @Column(nullable = false, updatable = false)
    val amount: Int,

    @Column(name = "awarded_at", nullable = false, updatable = false)
    val awardedAt: Instant,

    /** 소급분(기능 도입 전 완료, 첫 업적 판정의 보상). 누적 EXP에는 넣고 연속 일수·잔디·최근 이력에서는 뺀다 */
    @Column(nullable = false, updatable = false)
    val backfilled: Boolean = false,

    /** 지급 시점의 우선순위. TICKET 이력에만 있다 */
    @Enumerated(EnumType.STRING)
    @Column(updatable = false, length = 20)
    val priority: TicketPriority? = null,

    /** 지급할 때 기한 보너스를 받았는지 */
    @Column(name = "on_time", nullable = false, updatable = false)
    @ColumnDefault("false")
    val onTime: Boolean = false,
) {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null

    @Column(name = "revoked_at")
    var revokedAt: Instant? = null
        protected set

    /** 이미 회수한 이력이면 최초 회수 시각을 유지한다 */
    fun revoke(at: Instant) {
        if (revokedAt == null) revokedAt = at
    }

    /** 다시 완료하면 새로 지급하지 않고 되살린다 */
    fun restore() {
        revokedAt = null
    }
}
