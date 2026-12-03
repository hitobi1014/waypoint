package com.pms.auth.security

import com.pms.common.exception.ErrorCode
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.core.AuthenticationException
import org.springframework.security.web.AuthenticationEntryPoint
import org.springframework.stereotype.Component

/**
 * 미인증 요청: 로그인 페이지 리다이렉트 대신 401 + ApiResponse
 */
@Component
class ApiAuthenticationEntryPoint(
    private val errorResponseWriter: SecurityErrorResponseWriter,
) : AuthenticationEntryPoint {

    override fun commence(
        request: HttpServletRequest,
        response: HttpServletResponse,
        authException: AuthenticationException,
    ) {
        errorResponseWriter.write(response, ErrorCode.UNAUTHORIZED)
    }
}
