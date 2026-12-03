package com.pms.auth.service

import com.pms.auth.config.AuthProperties
import com.pms.auth.config.TestLoginEnabled
import com.pms.auth.entity.AuthProvider
import com.pms.auth.entity.User
import com.pms.auth.repository.UserRepository
import org.slf4j.LoggerFactory
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Component
import org.springframework.transaction.annotation.Transactional

/**
 * 설정값으로 테스트 계정을 생성/갱신한다. 해시가 git에 남지 않도록 Flyway를 쓰지 않는다.
 */
@Component
@TestLoginEnabled
class TestAccountSeeder(
    private val authProperties: AuthProperties,
    private val userRepository: UserRepository,
    private val passwordEncoder: PasswordEncoder,
) : ApplicationRunner {

    private val log = LoggerFactory.getLogger(TestAccountSeeder::class.java)

    @Transactional
    override fun run(args: ApplicationArguments) {
        val username = authProperties.testLogin.username
        val password = authProperties.testLogin.password
        require(username.isNotBlank() && password.isNotBlank()) {
            "테스트 로그인을 켜려면 TEST_LOGIN_USERNAME, TEST_LOGIN_PASSWORD 가 필요합니다"
        }
        require(password.toByteArray().size <= TestLoginService.MAX_PASSWORD_BYTES) {
            "테스트 계정 비밀번호는 72바이트를 넘을 수 없습니다"
        }

        val user = userRepository.findByProviderAndUsername(AuthProvider.TEST, username)
        if (user == null) {
            userRepository.save(User.test(username, encode(password)))
            log.warn("테스트 계정을 생성했습니다: {}", username)
        } else if (!passwordEncoder.matches(password, user.passwordHash)) {
            user.changePassword(encode(password))
            log.warn("테스트 계정 비밀번호를 갱신했습니다: {}", username)
        }
    }

    private fun encode(password: String): String = requireNotNull(passwordEncoder.encode(password))
}
