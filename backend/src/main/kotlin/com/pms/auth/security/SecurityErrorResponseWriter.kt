package com.pms.auth.security

import com.pms.common.dto.ApiResponse
import com.pms.common.exception.ErrorCode
import jakarta.servlet.http.HttpServletResponse
import org.springframework.http.MediaType
import org.springframework.stereotype.Component
import tools.jackson.databind.ObjectMapper

/**
 * 시큐리티 필터 단계의 에러는 GlobalExceptionHandler가 잡지 못하므로 직접 ApiResponse로 쓴다
 */
@Component
class SecurityErrorResponseWriter(
    private val objectMapper: ObjectMapper,
) {
    fun write(response: HttpServletResponse, errorCode: ErrorCode) {
        response.status = errorCode.status.value()
        response.contentType = MediaType.APPLICATION_JSON_VALUE
        response.characterEncoding = Charsets.UTF_8.name()

        val body = ApiResponse.error<Unit>(errorCode.code, errorCode.message)
        response.writer.write(objectMapper.writeValueAsString(body))
    }
}
