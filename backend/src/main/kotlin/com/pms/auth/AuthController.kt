package com.pms.auth

import com.pms.auth.dto.MeResponse
import com.pms.auth.security.UserPrincipal
import com.pms.auth.service.UserService
import com.pms.common.dto.ApiResponse
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

/** 로그아웃(POST /api/auth/logout)은 SecurityConfig의 LogoutFilter가 처리한다 */
@RestController
@RequestMapping("/api/auth")
class AuthController(
    private val userService: UserService,
) {
    @GetMapping("/me")
    fun me(@AuthenticationPrincipal principal: UserPrincipal): ApiResponse<MeResponse> =
        ApiResponse.success(userService.getMe(principal.userId))
}
