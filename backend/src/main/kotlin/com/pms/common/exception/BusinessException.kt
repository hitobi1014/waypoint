package com.pms.common.exception

/**
 * 비즈니스 로직 예외 (기본 클래스)
 */
open class BusinessException(
    val errorCode: ErrorCode,
    val customMessage: String? = null,
    val details: Map<String, Any>? = null
) : RuntimeException(customMessage ?: errorCode.message) {
    constructor(errorCode: ErrorCode) : this(errorCode, null, null)

    constructor(errorCode: ErrorCode, details: Map<String, Any>) : this(errorCode, null, details)
}