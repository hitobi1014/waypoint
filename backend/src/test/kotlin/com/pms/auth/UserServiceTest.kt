package com.pms.auth

import com.pms.auth.config.AuthProperties
import com.pms.auth.dto.GithubProfile
import com.pms.auth.entity.AuthProvider
import com.pms.auth.entity.User
import com.pms.auth.repository.UserRepository
import com.pms.auth.service.UserService
import com.pms.common.exception.UnauthorizedException
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Test
import org.springframework.data.repository.findByIdOrNull
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.test.util.ReflectionTestUtils
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotNull

class UserServiceTest {

    private val userRepository = mockk<UserRepository>()
    private val service = UserService(userRepository, AuthProperties(allowedGithubIds = listOf(100L)))

    private fun User.withId(id: Long) = also { ReflectionTestUtils.setField(it, "id", id) }

    @Test
    fun `허용되지 않은 계정은 조회나 저장 없이 거부한다`() {
        val e = assertFailsWith<OAuth2AuthenticationException> {
            service.loginWithGithub(GithubProfile(999L, "stranger", null, null))
        }

        assertEquals("not_allowed", e.error.errorCode)
        verify(exactly = 0) { userRepository.findByGithubId(any()) }
        verify(exactly = 0) { userRepository.save(any()) }
    }

    @Test
    fun `처음 로그인하면 GitHub 사용자를 생성한다`() {
        val saved = slot<User>()
        every { userRepository.findByGithubId(100L) } returns null
        every { userRepository.save(capture(saved)) } answers { saved.captured.withId(7L) }

        val userId = service.loginWithGithub(GithubProfile(100L, "octocat", "Octo", "https://avatar"))

        assertEquals(7L, userId)
        assertEquals(AuthProvider.GITHUB, saved.captured.provider)
        assertEquals(100L, saved.captured.githubId)
        assertNotNull(saved.captured.lastLoginAt)
    }

    @Test
    fun `다시 로그인하면 숫자 ID로 찾아 바뀐 프로필을 갱신한다`() {
        val user = User.github(100L, "old-login", "Old", null).withId(7L)
        every { userRepository.findByGithubId(100L) } returns user

        val userId = service.loginWithGithub(GithubProfile(100L, "new-login", "New", "https://avatar"))

        assertEquals(7L, userId)
        assertEquals("new-login", user.username)
        assertEquals("New", user.name)
        assertEquals("https://avatar", user.avatarUrl)
        verify(exactly = 0) { userRepository.save(any()) }
    }

    @Test
    fun `세션의 사용자가 없으면 401 예외를 던진다`() {
        every { userRepository.findByIdOrNull(1L) } returns null

        assertFailsWith<UnauthorizedException> { service.getMe(1L) }
    }
}
