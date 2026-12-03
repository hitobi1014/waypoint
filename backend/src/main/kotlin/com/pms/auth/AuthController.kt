package com.pms.auth

import com.pms.auth.config.SecurityConfig
import com.pms.auth.dto.MeResponse
import com.pms.auth.security.UserPrincipal
import com.pms.auth.service.UserService
import com.pms.common.dto.ApiResponse
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.net.URI

/** 로그아웃(POST /api/auth/logout)은 SecurityConfig의 LogoutFilter가 처리한다 */
@RestController
@RequestMapping("/api/auth")
class AuthController(
    private val userService: UserService,
) {
    /** 브라우저가 페이지 이동으로 호출한다. 실제 OAuth 요청 생성은 Spring Security 필터가 처리한다. */
    @GetMapping("/github")
    fun github(): ResponseEntity<Void> =
        ResponseEntity.status(HttpStatus.FOUND)
            .location(URI.create("${SecurityConfig.OAUTH_AUTHORIZATION_BASE_URI}/github"))
            .build()

    @GetMapping("/me")
    fun me(@AuthenticationPrincipal principal: UserPrincipal): ApiResponse<MeResponse> =
        ApiResponse.success(userService.getMe(principal.userId))
}
