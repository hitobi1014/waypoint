package com.pms.auth

import com.pms.auth.security.OAuthErrorCode
import org.junit.jupiter.api.Test
import kotlin.test.assertEquals

class OAuthErrorCodeTest {

    @Test
    fun `OAuth 에러 코드를 프론트용 코드로 변환한다`() {
        val expected = mapOf(
            "access_denied" to "access_denied",
            "not_allowed" to "not_allowed",
            "authorization_request_not_found" to "invalid_state",
            "invalid_token_response" to "github_error",
            "invalid_user_info_response" to "github_error",
            "redirect_uri_mismatch" to "github_error",
            "<script>" to "server_error",
        )

        expected.forEach { (input, output) -> assertEquals(output, OAuthErrorCode.from(input).value, input) }
        assertEquals("server_error", OAuthErrorCode.from(null).value)
    }
}
