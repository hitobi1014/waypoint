package com.pms.auth.service

import com.pms.auth.entity.RefreshToken
import com.pms.auth.jwt.JwtTokenProvider
import com.pms.auth.repository.RefreshTokenRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class AuthService(
    private val refreshTokenRepository: RefreshTokenRepository,
) {
    /**
     * 기존 리프레시 토큰 삭제
     */
    @Transactional
    fun logout(githubId: String) {
        refreshTokenRepository.deleteByGithubId(githubId)
    }

    @Transactional
    fun saveRefreshToken(refreshToken: RefreshToken) {
        refreshTokenRepository.save(refreshToken)
    }
}