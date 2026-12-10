package com.pms.player.dto

import com.pms.player.achievement.ItemCode

/** 전체 교체. 생략과 null은 해제다 */
data class UpdateEquipmentRequest(
    val titleCode: String? = null,
    val head: ItemCode? = null,
    val face: ItemCode? = null,
    val hand: ItemCode? = null,
)
