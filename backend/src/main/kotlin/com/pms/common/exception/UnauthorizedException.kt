package com.pms.common.exception

/**
 * 인증 실패 예외
 */
class UnauthorizedException(
    customMessage: String? = null,
) : BusinessException(ErrorCode.UNAUTHORIZED, customMessage)