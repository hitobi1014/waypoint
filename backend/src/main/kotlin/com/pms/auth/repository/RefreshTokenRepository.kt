package com.pms.auth.repository

import com.pms.auth.entity.RefreshToken
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.time.Instant

@Repository
interface RefreshTokenRepository : JpaRepository<RefreshToken, Long> {
    fun findByToken(token: String): RefreshToken?
    fun findByGithubId(githubId: String): RefreshToken?
    fun deleteByGithubId(githubId: String)
    fun deleteByExpiresAtBefore(now: Instant)
}