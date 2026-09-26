package com.pms.auth

import com.pms.auth.dto.RefreshTokenRequest
import com.pms.auth.dto.TokenResponse
import com.pms.auth.jwt.JwtTokenProvider
import com.pms.auth.repository.RefreshTokenRepository
import com.pms.auth.service.AuthService
import jakarta.servlet.http.HttpServletRequest
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Profile
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.time.Instant

@RestController
@RequestMapping("/api/auth")
class AuthController(
    private val jwtTokenProvider: JwtTokenProvider,
    private val authService: AuthService,
    private val refreshTokenRepository: RefreshTokenRepository,

    @Value("\${app.security.allowed-github-id}")
    private val allowedUserId: String
) {
    private val logger = LoggerFactory.getLogger(this::class.java)

    /**
     * 개발/테스트용 토큰 발급 엔드포인트
     * 프로덕션에서는 제거하거나 비활성화 필요
     */
    @PostMapping("/dev/token")
    @Profile("local", "dev")
    fun issueDevToken(
        @RequestParam userId: String?,
        request: HttpServletRequest,
    ): Map<String, String> {
        val githubId = userId ?: allowedUserId
        val clientIp = request.remoteAddr

        // 로깅 추가
        logger.warn(
            "[DEV] Token issued - userid: {}, IP: {}, timestamp: {}",
            githubId, clientIp, Instant.now()
        )

        val accessToken = jwtTokenProvider.generateAccessToken(githubId)
        val refreshToken = jwtTokenProvider.generateRefreshToken()

        return mapOf(
            "accessToken" to accessToken,
            "refreshToken" to refreshToken,
            "tokenType" to "Bearer"
        )
    }

    /**
     * 현재 로그인한 사용자 정보 조회
     */
    @GetMapping("/me")
    fun getCurrentUser(@AuthenticationPrincipal githubId: String?): ResponseEntity<Map<String, String>> {
        if (githubId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build()
        }

        return ResponseEntity.ok(mapOf("githubId" to githubId))
    }

    /**
     * Refresh Token으로 Access Token 갱신
     */
    @PostMapping("/refresh")
    fun refresh(@RequestBody request: RefreshTokenRequest): ResponseEntity<TokenResponse> {
        val refreshToken = refreshTokenRepository.findByToken(request.refreshToken)
            ?: return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(TokenResponse(error = "Invalid refresh token"))

        // Refresh Token 만료 체크
        if (refreshToken.isExpired()) {
            refreshTokenRepository.delete(refreshToken)
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(TokenResponse(error = "Refresh token expired"))
        }

        // 새 Access Token 생성
        val newAccessToken = jwtTokenProvider.generateAccessToken(refreshToken.githubId)

        return ResponseEntity.ok(
            TokenResponse(
                accessToken = newAccessToken,
                refreshToken = request.refreshToken
            )
        )
    }

    /**
     * 로그아웃 (Refresh Token 삭제)
     */
    @PostMapping("/logout")
    fun logout(@AuthenticationPrincipal githubId: String?): ResponseEntity<Map<String, String>> {
        if (githubId != null) {
            authService.logout(githubId)
        }
        return ResponseEntity.ok(mapOf("message" to "Logged out successfully"))
    }
}