package com.pms.auth

import com.pms.auth.service.LoginAttemptLimiter
import com.pms.common.exception.BusinessException
import com.pms.common.exception.ErrorCode
import org.junit.jupiter.api.Test
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.ZoneId
import java.time.ZoneOffset
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

class LoginAttemptLimiterTest {

    private class MutableClock(var now: Instant = Instant.parse("2026-01-01T00:00:00Z")) : Clock() {
        override fun instant(): Instant = now
        override fun getZone(): ZoneId = ZoneOffset.UTC
        override fun withZone(zone: ZoneId): Clock = this
    }

    private val clock = MutableClock()
    private val limiter = LoginAttemptLimiter(clock)

    private fun fail(key: String, times: Int) = repeat(times) { limiter.recordFailure(key) }

    @Test
    fun `실패가 4번이면 아직 허용한다`() {
        fail("ip", 4)

        limiter.checkAllowed("ip")
    }

    @Test
    fun `실패가 5번이면 차단한다`() {
        fail("ip", 5)

        val e = assertFailsWith<BusinessException> { limiter.checkAllowed("ip") }
        assertEquals(ErrorCode.TOO_MANY_LOGIN_ATTEMPTS, e.errorCode)
    }

    @Test
    fun `다른 키에는 영향이 없다`() {
        fail("ip-a", 5)

        limiter.checkAllowed("ip-b")
    }

    @Test
    fun `10분이 지나면 다시 허용하고 횟수를 새로 센다`() {
        fail("ip", 5)
        clock.now = clock.now.plus(Duration.ofMinutes(10))

        limiter.checkAllowed("ip")
        fail("ip", 4)
        limiter.checkAllowed("ip")
    }

    @Test
    fun `성공으로 초기화하면 횟수가 지워진다`() {
        fail("ip", 4)
        limiter.reset("ip")
        fail("ip", 4)

        limiter.checkAllowed("ip")
    }
}
