package com.pms.player.achievement

/** 업적 보상. 그대로 응답에 직렬화한다 */
sealed interface Reward {
    val type: String

    data class Title(val name: String) : Reward {
        override val type = "TITLE"
    }

    data class Item(val itemCode: ItemCode) : Reward {
        override val type = "ITEM"
        val name: String = itemCode.displayName
    }

    data class Exp(val amount: Int) : Reward {
        override val type = "EXP"
    }
}
