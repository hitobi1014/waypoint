package com.pms.common.config

import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletResponse
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.junit.jupiter.api.extension.ExtendWith
import org.springframework.boot.test.system.CapturedOutput
import org.springframework.boot.test.system.OutputCaptureExtension
import org.springframework.mock.web.MockHttpServletRequest
import org.springframework.mock.web.MockHttpServletResponse
import kotlin.test.assertContains
import kotlin.test.assertFalse

@ExtendWith(OutputCaptureExtension::class)
class RequestLoggingFilterTest {

    private val filter = RequestLoggingFilter()

    @Test
    fun `성공한 헬스체크는 기록하지 않는다`(output: CapturedOutput) {
        perform("/actuator/health/liveness", HttpServletResponse.SC_OK)

        assertFalse(output.out.contains("/actuator/health"))
    }

    @Test
    fun `실패한 헬스체크는 기록한다`(output: CapturedOutput) {
        perform("/actuator/health/readiness", HttpServletResponse.SC_SERVICE_UNAVAILABLE)

        assertContains(output.out, "GET /actuator/health/readiness -> 503")
    }

    @Test
    fun `필터까지 올라온 예외는 500으로 기록하고 다시 던진다`(output: CapturedOutput) {
        val chain = FilterChain { _, _ -> throw IllegalStateException("boom") }

        assertThrows<IllegalStateException> {
            filter.doFilter(MockHttpServletRequest("GET", "/api/projects"), MockHttpServletResponse(), chain)
        }

        assertContains(output.out, "GET /api/projects -> 500")
        assertContains(output.out, "IllegalStateException: boom")
    }

    private fun perform(uri: String, status: Int) {
        val chain = FilterChain { _, response -> (response as HttpServletResponse).status = status }
        filter.doFilter(MockHttpServletRequest("GET", uri), MockHttpServletResponse(), chain)
    }
}
