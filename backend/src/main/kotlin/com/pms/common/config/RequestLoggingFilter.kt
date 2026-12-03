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

        try {
            filterChain.doFilter(request, response)
        } finally {
            val elapsedMs = (System.nanoTime() - startNanos) / 1_000_000
            val status = response.status
            val query = request.queryString.takeUnless { request.requestURI.startsWith(AUTH_PATH_PREFIX) }
            val uri = query?.let { "${request.requestURI}?$it" } ?: request.requestURI
            val message = "[$requestId] ${request.method} $uri -> $status (${elapsedMs}ms) ip=${request.remoteAddr}"

            when {
                status >= 500 -> log.error(message)
                status >= 400 -> log.warn(message)
                else -> log.info(message)
            }
            MDC.remove(REQUEST_ID_KEY)
        }
    }

    companion object {
        private const val REQUEST_ID_KEY = "requestId"
        private const val REQUEST_ID_LENGTH = 8
        private const val AUTH_PATH_PREFIX = "/api/auth/"
        private val EXCLUDED_PREFIXES = listOf("/swagger-ui", "/v3/api-docs", "/favicon.ico")
    }
}
