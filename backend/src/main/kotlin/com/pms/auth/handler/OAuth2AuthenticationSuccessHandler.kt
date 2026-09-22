package com.pms.auth.handler

import com.pms.auth.entity.RefreshToken
import com.pms.auth.jwt.JwtTokenProvider
import com.pms.auth.repository.RefreshTokenRepository
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.beans.factory.annotation.Value
import org.springframework.security.core.Authentication
import org.springframework.security.oauth2.core.user.OAuth2User
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler
import org.springframework.stereotype.Component
import org.springframework.web.util.UriComponentsBuilder

@Component
class OAuth2AuthenticationSuccessHandler(
    @Value("\${app.security.allowed-github-id}")
    private val allowedUserId: String,

    @Value("\${app.frontend.redirect-url}")
    private val frontendRedirectUrl: String,

    private val jwtTokenProvider: JwtTokenProvider,
    private val refreshTokenRepository: RefreshTokenRepository
) : SimpleUrlAuthenticationSuccessHandler() {

    override fun onAuthenticationSuccess(
        request: HttpServletRequest,
        response: HttpServletResponse,
        authentication: Authentication
    ) {
        val oAuth2User = authentication.principal as OAuth2User
        val githubId = oAuth2User.getAttribute<String>("login")

        // 화이트리스트 검증
        if (githubId != allowedUserId) {
            logger.warn("Unauthorized GitHub user attempted login: $githubId")
            response.sendRedirect("/error?unauthorized=true")
            return
        }

        logger.info("Authorized user logged in: $githubId")

        // JWT 토큰 생성
        val accessToken = jwtTokenProvider.generateAccessToken(githubId!!)
        val refreshTokenValue = jwtTokenProvider.generateRefreshToken()

        // Refresh Token DB 저장 (기존 토큰 삭제 후 저장)
        refreshTokenRepository.deleteByGithubId(githubId)
        val refreshToken = RefreshToken(
            token = refreshTokenValue,
            githubId = githubId,
            expiresAt = jwtTokenProvider.getRefreshTokenExpiryDate()
        )
        refreshTokenRepository.save(refreshToken)

        // 프론트엔드로 리다이렉트 (쿼리 파라미터로 토큰 전달)
        val targetUrl = UriComponentsBuilder.fromUriString(frontendRedirectUrl)
            .queryParam("accessToken", accessToken)
            .queryParam("refreshToken", refreshTokenValue)
            .build()
            .toUriString()

        response.sendRedirect(targetUrl)
    }
}