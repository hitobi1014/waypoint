package com.pms.auth.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

/** toString에 비밀번호가 노출되지 않도록 data class를 쓰지 않는다 */
class TestLoginRequest(
    @field:NotBlank(message = "아이디를 입력해주세요")
    @field:Size(max = 100, message = "아이디는 100자를 넘을 수 없습니다")
    val username: String,

    @field:NotBlank(message = "비밀번호를 입력해주세요")
    @field:Size(max = 72, message = "비밀번호는 72자를 넘을 수 없습니다")
    val password: String,
)
