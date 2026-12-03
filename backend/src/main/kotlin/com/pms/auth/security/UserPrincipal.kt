package com.pms.auth.security

import org.springframework.security.core.GrantedAuthority
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.oauth2.core.user.OAuth2User
import java.io.Serializable

/**
 * 세션에 저장되는 로그인 주체. GitHub 로그인과 테스트 로그인이 같은 타입을 사용한다.
 * 프로필은 바뀔 수 있으므로 담지 않고 userId로 조회한다.
 */
data class UserPrincipal(val userId: Long) : OAuth2User, Serializable {

    override fun getName(): String = userId.toString()

    override fun getAttributes(): Map<String, Any> = emptyMap()

    override fun getAuthorities(): Collection<GrantedAuthority> = listOf(SimpleGrantedAuthority(ROLE_USER))

    companion object {
        private const val serialVersionUID = 1L
        private const val ROLE_USER = "ROLE_USER"
    }
}
