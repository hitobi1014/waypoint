package com.pms.auth

import com.pms.auth.entity.AuthProvider
import com.pms.auth.entity.User
import com.pms.auth.repository.UserRepository
import com.pms.auth.service.LoginAttemptLimiter
import com.pms.auth.service.TestLoginService
import com.pms.common.exception.BusinessException
import com.pms.common.exception.ErrorCode
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Test
import org.springframework.security.crypto.factory.PasswordEncoderFactories
import org.springframework.test.util.ReflectionTestUtils
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotNull

class TestLoginServiceTest {

    private val userRepository = mockk<UserRepository>()
    private val passwordEncoder = PasswordEncoderFactories.createDelegatingPasswordEncoder()
    private val limiter = mockk<LoginAttemptLimiter>(relaxUnitFun = true)
    private val service = TestLoginService(userRepository, passwordEncoder, limiter)

    private fun testUser(): User =
        User.test("tester", passwordEncoder.encode("correct-password")!!)
            .also { ReflectionTestUtils.setField(it, "id", 1L) }

    private fun givenUser(username: String, user: User?) {
        every { userRepository.findByProviderAndUsername(AuthProvider.TEST, username) } returns user
    }

    private fun assertLoginFails(username: String, password: String) {
        val e = assertFailsWith<BusinessException> { service.login(username, password, "ip") }
        assertEquals(ErrorCode.INVALID_CREDENTIALS, e.errorCode)
        verify(exactly = 1) { limiter.recordFailure("ip") }
        verify(exactly = 0) { limiter.reset(any()) }
    }

    @Test
    fun `비밀번호가 맞으면 사용자 정보를 반환하고 로그인 시각을 기록한다`() {
        val user = testUser()
        givenUser("tester", user)

        val me = service.login("tester", "correct-password", "ip")

        assertEquals(1L, me.id)
        assertEquals(AuthProvider.TEST, me.provider)
        assertNotNull(user.lastLoginAt)
        verify { limiter.reset("ip") }
    }

    @Test
    fun `비밀번호가 틀리면 실패를 기록한다`() {
        givenUser("tester", testUser())

        assertLoginFails("tester", "wrong-password")
    }

    @Test
    fun `없는 아이디도 같은 에러를 반환한다`() {
        givenUser("nobody", null)

        assertLoginFails("nobody", "dummy-password")
    }

    @Test
    fun `72바이트를 넘는 비밀번호는 실패 처리한다`() {
        givenUser("tester", testUser())

        assertLoginFails("tester", "가".repeat(25))
    }

    @Test
    fun `시도 제한에 걸리면 사용자를 조회하지 않는다`() {
        every { limiter.checkAllowed("ip") } throws BusinessException(ErrorCode.TOO_MANY_LOGIN_ATTEMPTS)

        assertFailsWith<BusinessException> { service.login("tester", "correct-password", "ip") }

        verify(exactly = 0) { userRepository.findByProviderAndUsername(any(), any()) }
    }
}
