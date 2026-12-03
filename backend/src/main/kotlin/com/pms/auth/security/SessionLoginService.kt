package com.pms.auth.security

import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.web.context.HttpSessionSecurityContextRepository
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy
import org.springframework.security.web.csrf.CsrfTokenRepository
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler
import org.springframework.stereotype.Component

/**
 * 인증 필터를 거치지 않는 JSON 로그인에서, 필터가 해주던 세션 처리를 대신한다
 */
@Component
class SessionLoginService(
    csrfTokenRepository: CsrfTokenRepository,
) {
    private val securityContextRepository = HttpSessionSecurityContextRepository()

    private val csrfAuthenticationStrategy = CsrfAuthenticationStrategy(csrfTokenRepository).apply {
        // 속성 이름을 null로 두면 토큰을 즉시 생성해, 로그인 응답에 새 XSRF-TOKEN 쿠키가 실린다
        setRequestHandler(CsrfTokenRequestAttributeHandler().apply { setCsrfRequestAttributeName(null) })
    }

    fun login(principal: UserPrincipal, request: HttpServletRequest, response: HttpServletResponse) {
        // 세션 고정 방지: 로그인 전에 알던 세션 ID는 더 이상 쓸 수 없게 한다
        request.getSession(true)
        request.changeSessionId()

        val authentication = UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.authorities)
        csrfAuthenticationStrategy.onAuthentication(authentication, request, response)

        val context = SecurityContextHolder.createEmptyContext()
        context.authentication = authentication
        SecurityContextHolder.setContext(context)
        securityContextRepository.saveContext(context, request, response)
    }
}
