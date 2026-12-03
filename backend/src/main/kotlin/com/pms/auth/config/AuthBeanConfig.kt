package com.pms.auth.config

import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.security.crypto.factory.PasswordEncoderFactories
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.security.web.csrf.CookieCsrfTokenRepository
import org.springframework.security.web.csrf.CsrfTokenRepository
import java.time.Clock

@Configuration
class AuthBeanConfig {

    @Bean
    fun passwordEncoder(): PasswordEncoder = PasswordEncoderFactories.createDelegatingPasswordEncoder()

    /**
     * 필터 체인과 JSON 로그인(토큰 교체)이 같은 저장소를 써야 한다. JS가 읽어야 하므로 HttpOnly가 아니다.
     * Secure는 요청의 스킴에 맡기지 않고 세션 쿠키 설정을 따른다 (TLS가 프록시에서 끝나면 누락될 수 있다).
     */
    @Bean
    fun csrfTokenRepository(
        @Value("\${server.servlet.session.cookie.secure:true}") secureCookie: Boolean,
    ): CsrfTokenRepository =
        CookieCsrfTokenRepository.withHttpOnlyFalse().apply {
            setCookieCustomizer { it.sameSite("Lax").secure(secureCookie) }
        }

    @Bean
    fun clock(): Clock = Clock.systemUTC()
}
