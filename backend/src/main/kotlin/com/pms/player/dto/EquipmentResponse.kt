package com.pms.player.dto

import com.pms.player.achievement.Achievement
import com.pms.player.achievement.ItemCode
import com.pms.player.achievement.Reward

data class EquipmentResponse(
    val head: ItemCode?,
    val face: ItemCode?,
    val hand: ItemCode?,
)

/** code는 칭호를 준 업적 code, name은 칭호 이름 */
data class TitleResponse(
    val code: String,
    val name: String,
) {
    companion object {
        fun of(achievement: Achievement) =
            TitleResponse(achievement.name, (achievement.reward as Reward.Title).name)
    }
}

data class UnseenAchievement(
    val code: String,
    val name: String,
)
