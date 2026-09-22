package com.pms.auth

import com.pms.auth.dto.RefreshTokenRequest
import com.pms.auth.dto.TokenResponse
import com.pms.auth.jwt.JwtTokenProvider
import com.pms.auth.repository.RefreshTokenRepository
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.core.user.OAuth2User
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/auth")
class AuthController(
    private val jwtTokenProvider: JwtTokenProvider,
    private val refreshTokenRepository: RefreshTokenRepository
) {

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
            refreshTokenRepository.deleteByGithubId(githubId)
        }
        return ResponseEntity.ok(mapOf("message" to "Logged out successfully"))
    }
}