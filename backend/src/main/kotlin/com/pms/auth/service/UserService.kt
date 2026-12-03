package com.pms.auth.service

import com.pms.auth.config.AuthProperties
import com.pms.auth.dto.GithubProfile
import com.pms.auth.dto.MeResponse
import com.pms.auth.entity.User
import com.pms.auth.repository.UserRepository
import com.pms.auth.security.OAuthErrorCode
import com.pms.common.exception.UnauthorizedException
import org.slf4j.LoggerFactory
import org.springframework.data.repository.findByIdOrNull
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.security.oauth2.core.OAuth2Error
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class UserService(
    private val userRepository: UserRepository,
    private val authProperties: AuthProperties,
) {
    private val log = LoggerFactory.getLogger(UserService::class.java)

    fun getMe(userId: Long): MeResponse {
        // 세션은 남아 있는데 사용자가 삭제된 경우
        val user = userRepository.findByIdOrNull(userId) ?: throw UnauthorizedException()
        return MeResponse.from(user)
    }

    /**
     * 허용된 GitHub 계정이면 사용자를 생성/갱신하고 userId를 반환한다
     */
    @Transactional
    fun loginWithGithub(profile: GithubProfile): Long {
        if (profile.id !in authProperties.allowedGithubIds) {
            log.warn("허용되지 않은 GitHub 계정의 로그인 시도: id={}, login={}", profile.id, profile.login)
            throw OAuth2AuthenticationException(OAuth2Error(OAuthErrorCode.NOT_ALLOWED.value))
        }

        val user = userRepository.findByGithubId(profile.id)
            ?.apply { updateGithubProfile(profile.login, profile.name, profile.avatarUrl) }
            ?: userRepository.save(User.github(profile.id, profile.login, profile.name, profile.avatarUrl))
        user.recordLogin()
        return requireNotNull(user.id)
    }
}
