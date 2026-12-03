package com.pms.auth.handler

import com.pms.auth.config.FrontendProperties
import com.pms.auth.security.OAuthErrorCode
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.slf4j.LoggerFactory
import org.springframework.security.core.AuthenticationException
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.security.web.authentication.AuthenticationFailureHandler
import org.springframework.stereotype.Component

@Component
class OAuth2AuthenticationFailureHandler(
    private val frontendProperties: FrontendProperties,
) : AuthenticationFailureHandler {

    private val log = LoggerFactory.getLogger(OAuth2AuthenticationFailureHandler::class.java)

    override fun onAuthenticationFailure(
        request: HttpServletRequest,
        response: HttpServletResponse,
        exception: AuthenticationException,
    ) {
        val oauthCode = (exception as? OAuth2AuthenticationException)?.error?.errorCode
        val errorCode = OAuthErrorCode.from(oauthCode)
        log.warn("GitHub 로그인 실패: oauthError={}, 응답코드={}, message={}", oauthCode, errorCode.value, exception.message)

        response.sendRedirect("${frontendProperties.url}/login?error=${errorCode.value}")
    }
}
