package com.pms.auth.handler

import com.pms.auth.config.FrontendProperties
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.core.Authentication
import org.springframework.security.web.authentication.AuthenticationSuccessHandler
import org.springframework.stereotype.Component

/** 인증은 세션 쿠키로 유지되므로 URL에 아무것도 싣지 않고 프론트의 고정 주소로 보낸다 */
@Component
class OAuth2AuthenticationSuccessHandler(
    private val frontendProperties: FrontendProperties,
) : AuthenticationSuccessHandler {

    override fun onAuthenticationSuccess(
        request: HttpServletRequest,
        response: HttpServletResponse,
        authentication: Authentication,
    ) {
        response.sendRedirect("${frontendProperties.url}/")
    }
}
