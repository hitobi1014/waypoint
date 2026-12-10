package com.pms.auth.repository

import com.pms.auth.entity.AuthProvider
import com.pms.auth.entity.User
import jakarta.persistence.LockModeType
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Lock
import org.springframework.data.jpa.repository.Query

interface UserRepository : JpaRepository<User, Long> {
    /** 사용자 행을 잠그고 조회한다. 같은 계정의 설정 쓰기를 한 줄로 세울 때 쓴다 */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM User u WHERE u.id = :id")
    fun findByIdForUpdate(id: Long): User?

    fun findByGithubId(githubId: Long): User?
    fun findByProviderAndUsername(provider: AuthProvider, username: String): User?
}
