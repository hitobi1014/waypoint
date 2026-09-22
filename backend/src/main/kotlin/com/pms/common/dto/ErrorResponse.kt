package com.pms.common.dto

import com.fasterxml.jackson.annotation.JsonInclude

/**
 * 에러 응답 DTO
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
data class ErrorResponse(
    val code: String,                           // 에러 코드 (예: "ENTITY_NOT_FOUND")
    val message: String,                        // 사용자용 에러 메시지
    val details: Map<String, Any>? = null,      // 추가 상세 정보 (선택)
    val fieldErrors: List<FieldError>? = null   // 필드 검증 에러 (선택)
)

/**
 * 필드 검증 에러
 */
data class FieldError(
    val field: String,          // 필드명
    val rejectedValue: Any?,    // 거부된 값
    val message: String         // 에러 메시지
)