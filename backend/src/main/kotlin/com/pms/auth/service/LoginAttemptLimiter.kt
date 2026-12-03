package com.pms.auth.service

import com.pms.common.exception.BusinessException
import com.pms.common.exception.ErrorCode
import org.springframework.stereotype.Component
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.util.concurrent.ConcurrentHashMap

/**
 * 로그인 실패 횟수 제한 (단일 서버 전제, 메모리 보관)
 */
@Component
class LoginAttemptLimiter(
    private val clock: Clock,
) {
    private data class Attempts(val count: Int, val windowStart: Instant)

    private val failures = ConcurrentHashMap<String, Attempts>()

    fun checkAllowed(key: String) {
        val attempts = failures[key] ?: return
        if (!isExpired(attempts) && attempts.count >= MAX_FAILURES) {
            throw BusinessException(ErrorCode.TOO_MANY_LOGIN_ATTEMPTS)
        }
    }

    fun recordFailure(key: String) {
        failures.values.removeIf(::isExpired)
        failures.compute(key) { _, current ->
            current?.copy(count = current.count + 1) ?: Attempts(1, clock.instant())
        }
    }

    fun reset(key: String) {
        failures.remove(key)
    }

    private fun isExpired(attempts: Attempts): Boolean =
        !clock.instant().isBefore(attempts.windowStart.plus(WINDOW))

    companion object {
        const val MAX_FAILURES = 5
        val WINDOW: Duration = Duration.ofMinutes(10)
    }
}
