package com.pms.player.dto

import com.pms.common.constant.ValidationLimits.MASCOT_NAME_MAX_LENGTH
import jakarta.validation.constraints.Size

/**
 * 보낸 항목만 바꾼다 (생략과 null은 유지).
 * 앞뒤 공백을 제거한 값으로 길이를 검증해야 하므로 data class가 아니라 초기화 시점에 다듬는다.
 */
class UpdatePlayerSettingsRequest(
    mascotName: String? = null,
    val effectsEnabled: Boolean? = null,
) {
    @field:Size(min = 1, max = MASCOT_NAME_MAX_LENGTH, message = "마스코트 이름은 1~${MASCOT_NAME_MAX_LENGTH}자여야 합니다")
    val mascotName: String? = mascotName?.trim()
}
