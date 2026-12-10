package com.pms.player.dto

import com.pms.player.achievement.Achievement
import com.pms.player.achievement.Reward
import java.time.Instant

data class AchievementResponse(
    val code: String,
    val name: String,
    val description: String,
    val hidden: Boolean,
    val earnedAt: Instant?,
    val progress: AchievementProgressResponse?,
    val reward: Reward?,
) {
    companion object {
        /**
         * 숨김 업적은 획득 전까지 이름, 설명, 진행률, 보상을 가린다.
         * 획득한 업적은 이후 조건이 깨져도 진행률을 가득 찬 것으로 보여준다.
         */
        fun of(achievement: Achievement, earnedAt: Instant?, current: Int): AchievementResponse {
            val masked = achievement.hidden && earnedAt == null
            val shown = if (earnedAt != null) achievement.target else minOf(current, achievement.target)
            return AchievementResponse(
                code = achievement.name,
                name = if (masked) "???" else achievement.displayName,
                description = if (masked) "숨겨진 업적" else achievement.description,
                hidden = achievement.hidden,
                earnedAt = earnedAt,
                progress = if (masked) null else AchievementProgressResponse(shown, achievement.target),
                reward = if (masked) null else achievement.reward,
            )
        }
    }
}

data class AchievementProgressResponse(
    val current: Int,
    val target: Int,
)
