package com.pms.auth.security

import com.pms.common.exception.ErrorCode
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.access.AccessDeniedException
import org.springframework.security.web.access.AccessDeniedHandler
import org.springframework.security.web.csrf.CsrfException
import org.springframework.stereotype.Component

/**
 * 403 + ApiResponse. 프론트가 토큰을 재발급받아 재시도할 수 있도록 CSRF 실패는 코드를 구분한다.
 */
@Component
class ApiAccessDeniedHandler(
    private val errorResponseWriter: SecurityErrorResponseWriter,
) : AccessDeniedHandler {

    override fun handle(
        request: HttpServletRequest,
        response: HttpServletResponse,
        accessDeniedException: AccessDeniedException,
    ) {
        val errorCode = if (accessDeniedException is CsrfException) {
            ErrorCode.CSRF_TOKEN_INVALID
        } else {
            ErrorCode.FORBIDDEN
        }
        errorResponseWriter.write(response, errorCode)
    }
}
