package com.pms.player.dto

data class PlayerStatsResponse(
    val level: Int,
    val totalExp: Int,
    val expIntoLevel: Int,
    val expToNextLevel: Int,
    val currentStreak: Int,
    val longestStreak: Int,
    val completedTicketCount: Int,
    val mascotName: String,
    val effectsEnabled: Boolean,
    val unseenLevelUp: UnseenLevelUp?,
    val title: TitleResponse?,
    val equipment: EquipmentResponse,
    val achievementEarned: Int,
    val achievementTotal: Int,
    /** 획득순 */
    val unseenAchievements: List<UnseenAchievement>,
    /** 달성순 */
    val unseenQuests: List<UnseenQuest>,
)

data class UnseenLevelUp(
    val fromLevel: Int,
    val toLevel: Int,
)
