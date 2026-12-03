package com.pms.auth

import com.pms.auth.config.TestLoginEnabled
import com.pms.auth.dto.MeResponse
import com.pms.auth.dto.TestLoginRequest
import com.pms.auth.security.SessionLoginService
import com.pms.auth.security.UserPrincipal
import com.pms.auth.service.TestLoginService
import com.pms.common.dto.ApiResponse
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import jakarta.validation.Valid
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

/** 테스트 로그인이 꺼진 환경에서는 등록되지 않아 404가 된다 */
@RestController
@RequestMapping("/api/auth")
@TestLoginEnabled
class TestLoginController(
    private val testLoginService: TestLoginService,
    private val sessionLoginService: SessionLoginService,
) {
    @PostMapping("/test-login")
    fun testLogin(
        @Valid @RequestBody body: TestLoginRequest,
        request: HttpServletRequest,
        response: HttpServletResponse,
    ): ApiResponse<MeResponse> {
        val me = testLoginService.login(body.username, body.password, request.remoteAddr)
        sessionLoginService.login(UserPrincipal(me.id), request, response)
        return ApiResponse.success(me)
    }
}
