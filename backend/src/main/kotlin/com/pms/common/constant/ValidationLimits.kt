package com.pms.common.constant

object ValidationLimits {
    /**
     * 프로젝트, 티켓, 마일스톤 설명(마크다운 원문)의 최대 길이.
     * `@Size`는 UTF-16 단위로 세므로 이모지는 보통 2글자다 (프론트의 JavaScript length와 같은 기준).
     */
    const val DESCRIPTION_MAX_LENGTH = 5000
}
