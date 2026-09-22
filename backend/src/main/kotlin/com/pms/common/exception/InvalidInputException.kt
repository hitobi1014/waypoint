package com.pms.common.exception

/**
 * 입력값 검증 실패 예외
 */
class InvalidInputException(
    customMessage: String? = null,
    details: Map<String, Any>? = null
) : BusinessException(ErrorCode.INVALID_INPUT_VALUE, customMessage, details)