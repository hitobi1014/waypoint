package com.pms.player

import com.pms.common.constant.ValidationLimits.MASCOT_NAME_MAX_LENGTH
import com.pms.common.entity.BaseEntity
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table

/**
 * 계정별 게임화 설정. 레벨과 EXP는 여기에 저장하지 않는다.
 * 행이 없는 계정은 기본값을 가진 것으로 본다.
 */
@Entity
@Table(name = "player_profiles")
class PlayerProfile(
    @Id
    @Column(name = "user_id")
    val userId: Long,
) : BaseEntity() {

    @Column(name = "mascot_name", nullable = false, length = MASCOT_NAME_MAX_LENGTH)
    var mascotName: String = DEFAULT_MASCOT_NAME
        protected set

    @Column(name = "effects_enabled", nullable = false)
    var effectsEnabled: Boolean = true
        protected set

    /** 레벨업 알림을 확인한 레벨 */
    @Column(name = "seen_level", nullable = false)
    var seenLevel: Int = LevelPolicy.FIRST_LEVEL
        protected set

    fun rename(mascotName: String) {
        this.mascotName = mascotName
    }

    fun changeEffects(enabled: Boolean) {
        this.effectsEnabled = enabled
    }

    /** 확인한 레벨은 내려가지 않는다 */
    fun acknowledgeLevel(level: Int) {
        if (level > seenLevel) seenLevel = level
    }

    companion object {
        const val DEFAULT_MASCOT_NAME = "몽이"
    }
}
