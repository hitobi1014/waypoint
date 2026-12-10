package com.pms.player.achievement

enum class ItemSlot {
    HEAD,
    FACE,
    HAND,
}

/** 착용 아이템. 이름과 순서는 API 계약의 일부이므로 바꾸지 않는다 */
enum class ItemCode(val slot: ItemSlot, val displayName: String) {
    RIBBON(ItemSlot.HEAD, "리본"),
    HEADPHONE(ItemSlot.HEAD, "헤드폰"),
    WIZARD_HAT(ItemSlot.HEAD, "마법사 모자"),
    GLASSES(ItemSlot.FACE, "안경"),
    SWORD(ItemSlot.HAND, "검"),
    STAFF(ItemSlot.HAND, "지팡이"),
}
