package com.pms.auth.service

import com.pms.auth.dto.GithubProfile
import com.pms.auth.security.OAuthErrorCode
import com.pms.auth.security.UserPrincipal
import org.slf4j.LoggerFactory
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.security.oauth2.core.OAuth2Error
import org.springframework.security.oauth2.core.OAuth2ErrorCodes
import org.springframework.security.oauth2.core.user.OAuth2User
import org.springframework.stereotype.Service

/**
 * GitHub 사용자 조회 후 허용 계정인지 확인한다. 여기서 거부하면 인증이 성립하지 않는다.
 * GitHub 호출까지 트랜잭션으로 감싸지 않도록 DB 작업은 [UserService]에 맡긴다.
 */
@Service
class CustomOAuth2UserService(
    private val userService: UserService,
) : DefaultOAuth2UserService() {

    private val log = LoggerFactory.getLogger(CustomOAuth2UserService::class.java)

    override fun loadUser(userRequest: OAuth2UserRequest): OAuth2User {
        val attributes = super.loadUser(userRequest).attributes
        val profile = GithubProfile.from(attributes)
            ?: throw OAuth2AuthenticationException(OAuth2Error(INVALID_USER_INFO))

        return try {
            UserPrincipal(userService.loginWithGithub(profile))
        } catch (e: OAuth2AuthenticationException) {
            throw e
        } catch (e: Exception) {
            // 그대로 던지면 500이 되므로, 실패 핸들러를 타도록 감싼다
            log.error("GitHub 로그인 처리 실패", e)
            throw OAuth2AuthenticationException(OAuth2Error(OAuth2ErrorCodes.SERVER_ERROR), e)
        }
    }

    companion object {
        private const val INVALID_USER_INFO = "invalid_user_info_response"
    }
}
