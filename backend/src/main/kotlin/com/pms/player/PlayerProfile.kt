package com.pms.player

import com.pms.common.constant.ValidationLimits.MASCOT_NAME_MAX_LENGTH
import com.pms.common.entity.BaseEntity
import com.pms.player.achievement.Achievement
import com.pms.player.achievement.ItemCode
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant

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

    /** 착용한 칭호. 값은 칭호를 준 업적 */
    @Enumerated(EnumType.STRING)
    @Column(name = "title_code", length = 30)
    var titleCode: Achievement? = null
        protected set

    @Enumerated(EnumType.STRING)
    @Column(name = "head_item", length = 20)
    var headItem: ItemCode? = null
        protected set

    @Enumerated(EnumType.STRING)
    @Column(name = "face_item", length = 20)
    var faceItem: ItemCode? = null
        protected set

    @Enumerated(EnumType.STRING)
    @Column(name = "hand_item", length = 20)
    var handItem: ItemCode? = null
        protected set

    @Column(name = "achievements_judged_at")
    var achievementsJudgedAt: Instant? = null
        protected set

    /** 첫 업적 판정을 마쳤는지 */
    val achievementsJudged: Boolean
        get() = achievementsJudgedAt != null

    fun markAchievementsJudged(at: Instant) {
        if (achievementsJudgedAt == null) achievementsJudgedAt = at
    }

    /** 착용 전체를 교체한다. 소유 여부와 부위는 호출 전에 검증한다 */
    fun equip(title: Achievement?, head: ItemCode?, face: ItemCode?, hand: ItemCode?) {
        titleCode = title
        headItem = head
        faceItem = face
        handItem = hand
    }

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
