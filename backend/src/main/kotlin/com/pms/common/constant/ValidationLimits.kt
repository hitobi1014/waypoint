package com.pms.common.constant

object ValidationLimits {
    /**
     * 프로젝트, 티켓, 마일스톤 설명(마크다운 원문)의 최대 길이.
     * `@Size`는 UTF-16 단위로 세므로 이모지는 보통 2글자다 (프론트의 JavaScript length와 같은 기준).
     */
    const val DESCRIPTION_MAX_LENGTH = 5000

    const val DOCUMENT_TITLE_MAX_LENGTH = 200

    /** 문서 본문(마크다운 원문)의 최대 길이. 세는 기준은 위와 같다. */
    const val DOCUMENT_CONTENT_MAX_LENGTH = 100_000

    const val TECH_STACK_NAME_MAX_LENGTH = 100
    const val TECH_STACK_VERSION_MAX_LENGTH = 50
    const val TECH_STACK_DESCRIPTION_MAX_LENGTH = 200

    const val MASCOT_NAME_MAX_LENGTH = 20
}
