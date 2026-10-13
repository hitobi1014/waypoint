package com.pms.auth.config

import com.pms.auth.handler.OAuth2AuthenticationFailureHandler
import com.pms.auth.handler.OAuth2AuthenticationSuccessHandler
import com.pms.auth.jwt.JwtAuthenticationFilter
import com.pms.auth.service.CustomOAuth2UserService
import jakarta.annotation.PostConstruct
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter
import org.springframework.web.cors.CorsConfigurationSource

@Configuration
@EnableWebSecurity
class SecurityConfig(
    @Value("\${spring.profiles.active:default}")
    private val activeProfile: String,

    private val customOAuth2UserService: CustomOAuth2UserService,
    private val oAuth2AuthenticationSuccessHandler: OAuth2AuthenticationSuccessHandler,
    private val oAuth2AuthenticationFailureHandler: OAuth2AuthenticationFailureHandler,
    private val jwtAuthenticationFilter: JwtAuthenticationFilter,
) {
    private val log = LoggerFactory.getLogger(SecurityConfig::class.java)

    @PostConstruct
    fun init() {
        log.info("=== Security Configuration ===")
        log.info("Active Profile: {}", activeProfile)
        log.info("Swagger Enabled: {}", activeProfile in listOf("local", "dev"))
        log.info("==============================")
    }

    @Bean
    fun securityFilterChain(http: HttpSecurity, corsConfigurationSource: CorsConfigurationSource): SecurityFilterChain {
        http
            .csrf { it.disable() }
            .cors { it.configurationSource(corsConfigurationSource) }
            .authorizeHttpRequests { auth ->
                // 개발 환경만 swagger 접근
                if (activeProfile == "local" || activeProfile == "dev") {
                    auth.requestMatchers(
                        "/api/**", // TODO 1차 개발 완료 후 JWT 적용 테스트하기
                        "/swagger-ui/**",
                        "/swagger-ui.html",
                        "/v3/api-docs/**",
                        "/api-docs/**",
                        "/api/auth/dev/**", // 개발용 토큰 발급 등
                    ).permitAll()
                }
                auth
                    // 인증 없이 접근 가능한 경로
                    .requestMatchers(
                        "/",
                        "/error",
                        "/login/**",
                        "/oauth2/**",
                        "/api/auth/refresh",  // Refresh Token 갱신 엔드포인트
                    ).permitAll()
                    // 나머지 인증 필요
                    .anyRequest().authenticated()
            }
            .oauth2Login { oauth2 ->
                oauth2
                    .userInfoEndpoint { it.userService(customOAuth2UserService) }
                    .successHandler(oAuth2AuthenticationSuccessHandler)
                    .failureHandler(oAuth2AuthenticationFailureHandler)
            }
            .sessionManagement { session ->
                // JWT 사용: 세션 사용 안 함 (STATELESS)
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            }
            .logout { logout ->
                logout
                    .logoutUrl("/api/auth/logout")
                    .logoutSuccessUrl("/")
                    .invalidateHttpSession(true)
                    .deleteCookies("JSESSIONID")
            }

        // JWT 필터 추가 (UsernamePasswordAuthenticationFilter 앞에)
        http.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter::class.java)

        return http.build()
    }
}