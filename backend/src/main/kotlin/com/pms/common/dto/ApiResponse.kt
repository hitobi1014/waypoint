package com.pms.common.dto

import com.fasterxml.jackson.annotation.JsonInclude

/**
 * 공통 API 응답 래퍼
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
data class ApiResponse<T>(
    val success: Boolean,
    val data: T? = null,
    val error: ErrorResponse? = null,
    val timestamp: Long = System.currentTimeMillis()
) {
    companion object {
        /**
         * 성공 응답 (데이터 있음)
         */
        fun <T> success(data: T): ApiResponse<T> {
            return ApiResponse(
                success = true,
                data = data
            )
        }

        /**
         * 성공 응답 (데이터 없음)
         */
        fun <T> success(): ApiResponse<T> {
            return ApiResponse(success = true)
        }

        /**
         * 실패 응답
         */
        fun <T> error(errorResponse: ErrorResponse): ApiResponse<T> {
            return ApiResponse(
                success = false,
                error = errorResponse
            )
        }

        /**
         * 실패 응답 (간편 생성)
         */
        fun <T> error(code: String, message: String): ApiResponse<T> {
            return ApiResponse(
                success = false,
                error = ErrorResponse(code = code, message = message)
            )
        }
    }
}