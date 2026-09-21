package com.pms.auth.jwt

import io.jsonwebtoken.Claims
import io.jsonwebtoken.Jwts
import io.jsonwebtoken.security.Keys
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.time.Instant
import java.util.Date
import java.util.UUID
import javax.crypto.SecretKey

@Component
class JwtTokenProvider(
    @Value("\${app.jwt.secret}")
    private val jwtSecret: String,

    @Value("\${app.jwt.access-token-expiration}")
    private val accessTokenExpiration: Long,

    @Value("\${app.jwt.refresh-token-expiration}")
    private val refreshTokenExpiration: Long
) {
    private val secretKey: SecretKey by lazy {
        Keys.hmacShaKeyFor(jwtSecret.toByteArray())
    }

    /**
     * Access Token 생성
     */
    fun generateAccessToken(githubId: String): String {
        val now = Instant.now()
        val expiryDate = Date.from(now.plusMillis(accessTokenExpiration))

        return Jwts.builder()
            .subject(githubId)
            .issuedAt(Date.from(now))
            .expiration(expiryDate)
            .signWith(secretKey)
            .compact()
    }

    /**
     * Refresh Token 생성 (단순 UUID 사용)
     */
    fun generateRefreshToken(): String {
        return UUID.randomUUID().toString()
    }

    /**
     * JWT에서 Github ID 추출
     */
    fun getGithubIdFromToken(token: String): String {
        return getClaims(token).subject
    }

    /**
     * JWT 유효성 검증
     */
    fun validateToken(token: String): Boolean {
        return try {
            getClaims(token)
            true
        } catch (e: Exception) {
            false
        }
    }

    /**
     * JWT Claims 파싱
     */
    private fun getClaims(token: String): Claims {
        return Jwts.parser()
            .verifyWith(secretKey)
            .build()
            .parseSignedClaims(token)
            .payload
    }

    /**
     * Refresh Token 만료 시간 계산
     */
    fun getRefreshTokenExpiryDate(): Instant {
        return Instant.now().plusMillis(refreshTokenExpiration)
    }
}