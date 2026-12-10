package com.pms.player.achievement

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import jakarta.persistence.UniqueConstraint
import java.time.Instant

/** 업적 획득 기록 */
@Entity
@Table(
    name = "user_achievements",
    uniqueConstraints = [UniqueConstraint(name = "uk_user_achievements_code", columnNames = ["user_id", "code"])],
)
class UserAchievement(
    @Column(name = "user_id", nullable = false, updatable = false)
    val userId: Long,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 30)
    val code: Achievement,

    @Column(name = "earned_at", nullable = false, updatable = false)
    val earnedAt: Instant,

    seenAt: Instant? = null,
) {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null

    /** 획득 알림을 확인한 시각. null이면 안 본 알림 */
    @Column(name = "seen_at")
    var seenAt: Instant? = seenAt
        protected set

    fun markSeen(at: Instant) {
        if (seenAt == null) seenAt = at
    }
}
