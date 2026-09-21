package com.pms.auth.handler

import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.beans.factory.annotation.Value
import org.springframework.security.core.Authentication
import org.springframework.security.oauth2.core.user.OAuth2User
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler
import org.springframework.stereotype.Component

@Component
class OAuth2AuthenticationSuccessHandler(
    @Value("\${app.security.allowed-github-id}")
    private val allowedUserId: String
) : SimpleUrlAuthenticationSuccessHandler() {

    override fun onAuthenticationSuccess(
        request: HttpServletRequest,
        response: HttpServletResponse,
        authentication: Authentication
    ) {
        val oAuth2User = authentication.principal as OAuth2User
        val userId = oAuth2User.getAttribute<String>("login")

        if (userId != allowedUserId) {
            logger.warn("Unauthorized GitHub user attempted login: $userId")
            response.sendRedirect("/error?unauthorized=true")
            return
        }

        logger.info("Authorized user logged in: $userId")
        // TODO 프론트엔드 URL로 리다이렉트 (개발/운영 환경에 따라 분기)
        defaultTargetUrl = "http://localhost:3000/dashboard"
        super.onAuthenticationSuccess(request, response, authentication)
    }
}