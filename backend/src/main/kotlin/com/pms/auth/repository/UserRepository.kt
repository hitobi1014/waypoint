package com.pms.auth.repository

import com.pms.auth.entity.AuthProvider
import com.pms.auth.entity.User
import org.springframework.data.jpa.repository.JpaRepository

interface UserRepository : JpaRepository<User, Long> {
    fun findByGithubId(githubId: Long): User?
    fun findByProviderAndUsername(provider: AuthProvider, username: String): User?
}
