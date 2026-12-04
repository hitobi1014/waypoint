package com.pms.common.config

import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.slf4j.LoggerFactory
import org.slf4j.MDC
import org.springframework.core.Ordered
import org.springframework.core.annotation.Order
import org.springframework.stereotype.Component
import org.springframework.web.filter.OncePerRequestFilter
import java.util.UUID

/**
 * 모든 요청의 접근 로그를 남기는 필터.
 * Security 필터 체인보다 먼저 실행되어 401/403 등 컨트롤러에 도달하지 못한 요청도 기록한다.
 * 헤더(Authorization 등)와 body는 민감정보 노출 방지를 위해 기록하지 않는다.
 * 인증 경로의 쿼리스트링(OAuth code, state)도 기록하지 않는다.
 * 헬스체크는 주기적으로 호출되므로 실패한 경우만 기록한다.
 * requestId 는 MDC 에 담아 logging.pattern.level 로 출력한다.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class RequestLoggingFilter : OncePerRequestFilter() {

    private val log = LoggerFactory.getLogger(RequestLoggingFilter::class.java)

    override fun shouldNotFilter(request: HttpServletRequest): Boolean {
        val path = request.requestURI
        return EXCLUDED_PREFIXES.any { path.startsWith(it) }
    }

    override fun doFilterInternal(
        request: HttpServletRequest,
        response: HttpServletResponse,
        filterChain: FilterChain,
    ) {
        val requestId = UUID.randomUUID().toString().substring(0, REQUEST_ID_LENGTH)
        MDC.put(REQUEST_ID_KEY, requestId)
        val startNanos = System.nanoTime()

        var failure: Throwable? = null

        try {
            filterChain.doFilter(request, response)
        } catch (e: Throwable) {
            failure = e
            throw e
        } finally {
            val elapsedMs = (System.nanoTime() - startNanos) / 1_000_000
            // 예외가 여기까지 올라오면 응답 상태는 아직 바뀌기 전(200)이므로 500으로 기록한다
            val status = if (failure != null) HttpServletResponse.SC_INTERNAL_SERVER_ERROR else response.status
            logAccess(request, status, elapsedMs, failure)
            MDC.remove(REQUEST_ID_KEY)
        }
    }

    private fun logAccess(request: HttpServletRequest, status: Int, elapsedMs: Long, failure: Throwable?) {
        if (status < 400 && request.requestURI.startsWith(HEALTH_PATH_PREFIX)) return

        val query = request.queryString.takeUnless { request.requestURI.startsWith(AUTH_PATH_PREFIX) }
        val uri = query?.let { "${request.requestURI}?$it" } ?: request.requestURI
        val message = "${request.method} $uri -> $status (${elapsedMs}ms) ip=${request.remoteAddr}"

        when {
            failure != null -> log.error(message, failure)
            status >= 500 -> log.error(message)
            status >= 400 -> log.warn(message)
            else -> log.info(message)
        }
    }

    companion object {
        private const val REQUEST_ID_KEY = "requestId"
        private const val REQUEST_ID_LENGTH = 8
        private const val AUTH_PATH_PREFIX = "/api/auth/"
        private const val HEALTH_PATH_PREFIX = "/actuator/health"
        private val EXCLUDED_PREFIXES = listOf("/swagger-ui", "/v3/api-docs", "/favicon.ico")
    }
}
