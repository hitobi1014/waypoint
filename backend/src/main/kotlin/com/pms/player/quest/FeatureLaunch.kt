package com.pms.player.quest

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant

/** 기능 출시 시각. 마이그레이션이 한 번 기록하고 애플리케이션은 읽기만 한다 */
@Entity
@Table(name = "feature_launches")
class FeatureLaunch(
    @Id
    @Column(length = 30)
    val feature: String,

    @Column(name = "launched_at", nullable = false)
    val launchedAt: Instant,
) {
    companion object {
        const val WEEKLY_QUEST = "WEEKLY_QUEST"
    }
}
