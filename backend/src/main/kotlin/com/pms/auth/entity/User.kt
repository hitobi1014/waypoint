package com.pms.auth.entity

import com.pms.common.entity.BaseEntity
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant

/**
 * 로그인 사용자. GitHub 사용자는 [githubId]로, 테스트 계정은 [username]으로 식별한다.
 * provider 별 필수 컬럼 조합은 DB 제약(ck_users_provider)과 팩토리 메서드가 함께 보장한다.
 */
@Entity
@Table(name = "users")
class User private constructor(
    provider: AuthProvider,
    githubId: Long?,
    username: String,
    passwordHash: String?,
    name: String?,
    avatarUrl: String?,
) : BaseEntity() {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    var provider: AuthProvider = provider
        protected set

    @Column(name = "github_id")
    var githubId: Long? = githubId
        protected set

    @Column(nullable = false, length = 100)
    var username: String = username
        protected set

    @Column(name = "password_hash")
    var passwordHash: String? = passwordHash
        protected set

    @Column
    var name: String? = name
        protected set

    @Column(name = "avatar_url", length = 500)
    var avatarUrl: String? = avatarUrl
        protected set

    @Column(name = "last_login_at")
    var lastLoginAt: Instant? = null
        protected set

    /**
     * GitHub 프로필은 바뀔 수 있으므로 로그인할 때마다 갱신한다
     */
    fun updateGithubProfile(username: String, name: String?, avatarUrl: String?) {
        check(provider == AuthProvider.GITHUB) { "GitHub 사용자만 프로필을 갱신할 수 있습니다" }
        this.username = username
        this.name = name
        this.avatarUrl = avatarUrl
    }

    fun changePassword(passwordHash: String) {
        check(provider == AuthProvider.TEST) { "테스트 계정만 비밀번호를 가질 수 있습니다" }
        this.passwordHash = passwordHash
    }

    fun recordLogin(loggedInAt: Instant = Instant.now()) {
        this.lastLoginAt = loggedInAt
    }

    companion object {
        fun github(githubId: Long, username: String, name: String?, avatarUrl: String?): User =
            User(AuthProvider.GITHUB, githubId, username, null, name, avatarUrl)

        fun test(username: String, passwordHash: String): User =
            User(AuthProvider.TEST, null, username, passwordHash, null, null)
    }
}
