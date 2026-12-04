package com.pms.auth.config

import com.pms.auth.handler.OAuth2AuthenticationFailureHandler
import com.pms.auth.handler.OAuth2AuthenticationSuccessHandler
import com.pms.auth.security.ApiAccessDeniedHandler
import com.pms.auth.security.ApiAuthenticationEntryPoint
import com.pms.auth.service.CustomOAuth2UserService
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.env.Environment
import org.springframework.core.env.Profiles
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatus
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler
import org.springframework.security.web.csrf.CsrfTokenRepository
import org.springframework.security.web.savedrequest.NullRequestCache

/**
 * 세션 + HttpOnly 쿠키 기반 인증 설정.
 * 프론트는 프록시를 통해 같은 origin으로 호출하므로 CORS는 열지 않는다.
 */
@Configuration
@EnableWebSecurity
class SecurityConfig(
    private val environment: Environment,
    private val authenticationEntryPoint: ApiAuthenticationEntryPoint,
    private val accessDeniedHandler: ApiAccessDeniedHandler,
    private val csrfTokenRepository: CsrfTokenRepository,
    private val oAuth2UserService: CustomOAuth2UserService,
    private val oAuth2SuccessHandler: OAuth2AuthenticationSuccessHandler,
    private val oAuth2FailureHandler: OAuth2AuthenticationFailureHandler,
) {

    @Bean
    fun securityFilterChain(http: HttpSecurity): SecurityFilterChain {
        http
            // XSRF-TOKEN 쿠키를 발급하고, 변경 요청의 X-XSRF-TOKEN 헤더와 비교한다
            .csrf { it.spa().csrfTokenRepository(csrfTokenRepository) }
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED) }
            // 로그인 후 원래 요청으로 되돌리지 않으므로, 미인증 요청 때문에 세션이 생기지 않게 한다
            .requestCache { it.requestCache(NullRequestCache()) }
            .authorizeHttpRequests { auth ->
                // swagger는 개발 환경에서만 공개
                if (environment.acceptsProfiles(Profiles.of("local", "dev"))) {
                    auth.requestMatchers(*SWAGGER_PATHS).permitAll()
                }
                auth
                    .requestMatchers("/error").permitAll()
                    .requestMatchers(HttpMethod.GET, *HEALTH_PATHS).permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/auth/test-login").permitAll()
                    .requestMatchers(
                        HttpMethod.GET,
                        "/api/auth/github",
                        "$OAUTH_AUTHORIZATION_BASE_URI/*",
                        OAUTH_CALLBACK_URI,
                    ).permitAll()
                    .anyRequest().authenticated()
            }
            .exceptionHandling {
                it.authenticationEntryPoint(authenticationEntryPoint)
                    .accessDeniedHandler(accessDeniedHandler)
            }
            .oauth2Login { oauth2 ->
                oauth2
                    .authorizationEndpoint { it.baseUri(OAUTH_AUTHORIZATION_BASE_URI) }
                    // application.yml의 redirect-uri 경로와 같아야 한다
                    .redirectionEndpoint { it.baseUri(OAUTH_CALLBACK_URI) }
                    .userInfoEndpoint { it.userService(oAuth2UserService) }
                    .successHandler(oAuth2SuccessHandler)
                    .failureHandler(oAuth2FailureHandler)
            }
            .logout {
                it.logoutUrl("/api/auth/logout")
                    .logoutSuccessHandler(HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT))
                    .deleteCookies(SESSION_COOKIE_NAME)
            }

        return http.build()
    }

    companion object {
        /** '/api/auth'로 두면 '/api/auth/me'까지 provider 이름으로 해석되므로 하위 경로를 쓴다 */
        const val OAUTH_AUTHORIZATION_BASE_URI = "/api/auth/oauth2/authorization"
        const val OAUTH_CALLBACK_URI = "/api/auth/github/callback"

        /** application.yml의 server.servlet.session.cookie.name 과 같아야 한다 */
        private const val SESSION_COOKIE_NAME = "PMS_SESSION"
        private val HEALTH_PATHS =
            arrayOf("/actuator/health", "/actuator/health/liveness", "/actuator/health/readiness")
        private val SWAGGER_PATHS = arrayOf("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**", "/api-docs/**")
    }
}
