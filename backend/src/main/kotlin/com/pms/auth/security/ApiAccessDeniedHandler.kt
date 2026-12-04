package com.pms.auth.security

import com.pms.common.exception.ErrorCode
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.slf4j.LoggerFactory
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

    private val log = LoggerFactory.getLogger(ApiAccessDeniedHandler::class.java)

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
        // 접근 로그의 403 만으로는 CSRF 실패인지 권한 문제인지 알 수 없다
        log.warn("접근 거부: {} - {}", errorCode.code, accessDeniedException.message)
        errorResponseWriter.write(response, errorCode)
    }
}
