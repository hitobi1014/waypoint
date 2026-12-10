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
)

data class UnseenLevelUp(
    val fromLevel: Int,
    val toLevel: Int,
)
