package com.pms.player.quest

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
import java.time.LocalDate

/** 퀘스트 달성 기록. 완료를 취소해도 지우지 않는다 */
@Entity
@Table(
    name = "user_quests",
    uniqueConstraints = [
        UniqueConstraint(name = "uk_user_quests_week_code", columnNames = ["user_id", "week_start", "code"]),
    ],
)
class UserQuest(
    @Column(name = "user_id", nullable = false, updatable = false)
    val userId: Long,

    @Column(name = "week_start", nullable = false, updatable = false)
    val weekStart: LocalDate,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 30)
    val code: Quest,

    @Column(name = "completed_at", nullable = false, updatable = false)
    val completedAt: Instant,
) {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null

    /** 달성 알림을 확인한 시각. null이면 안 본 알림 */
    @Column(name = "seen_at")
    var seenAt: Instant? = null
        protected set

    fun markSeen(at: Instant) {
        if (seenAt == null) seenAt = at
    }
}
