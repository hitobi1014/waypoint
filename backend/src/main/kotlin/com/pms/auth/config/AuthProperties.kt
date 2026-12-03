package com.pms.auth.config

import org.springframework.boot.context.properties.ConfigurationProperties

@ConfigurationProperties(prefix = "app.auth")
data class AuthProperties(
    val testLogin: TestLogin = TestLogin(),
) {
    /**
     * 테스트 계정 설정. 비밀번호가 로그에 남지 않도록 data class를 쓰지 않는다.
     */
    class TestLogin(
        val enabled: Boolean = false,
        val username: String = "",
        val password: String = "",
    )
}
