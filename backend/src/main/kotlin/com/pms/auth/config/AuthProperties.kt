package com.pms.auth.config

import org.springframework.boot.context.properties.ConfigurationProperties

@ConfigurationProperties(prefix = "app.auth")
data class AuthProperties(
    /** 로그인을 허용할 GitHub 숫자 ID. 비어 있으면 아무도 로그인할 수 없다 */
    val allowedGithubIds: List<Long> = emptyList(),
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
