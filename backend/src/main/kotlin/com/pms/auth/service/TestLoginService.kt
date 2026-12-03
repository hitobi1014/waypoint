package com.pms.auth.service

import com.pms.auth.config.TestLoginEnabled
import com.pms.auth.dto.MeResponse
import com.pms.auth.entity.AuthProvider
import com.pms.auth.repository.UserRepository
import com.pms.common.exception.BusinessException
import com.pms.common.exception.ErrorCode
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@TestLoginEnabled
class TestLoginService(
    private val userRepository: UserRepository,
    private val passwordEncoder: PasswordEncoder,
    private val loginAttemptLimiter: LoginAttemptLimiter,
) {
    /** 아이디가 없을 때도 같은 시간이 걸리도록 비교할 해시 */
    private val dummyHash: String by lazy { requireNotNull(passwordEncoder.encode("dummy-password")) }

    @Transactional
    fun login(username: String, password: String, clientKey: String): MeResponse {
        loginAttemptLimiter.checkAllowed(clientKey)

        val user = userRepository.findByProviderAndUsername(AuthProvider.TEST, username)
        // BCrypt는 72바이트까지만 처리한다
        val matches = password.toByteArray().size <= MAX_PASSWORD_BYTES &&
            passwordEncoder.matches(password, user?.passwordHash ?: dummyHash)

        if (user == null || !matches) {
            loginAttemptLimiter.recordFailure(clientKey)
            throw BusinessException(ErrorCode.INVALID_CREDENTIALS)
        }

        loginAttemptLimiter.reset(clientKey)
        user.recordLogin()
        return MeResponse.from(user)
    }

    companion object {
        const val MAX_PASSWORD_BYTES = 72
    }
}
