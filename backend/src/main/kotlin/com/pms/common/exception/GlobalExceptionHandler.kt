package com.pms.common.exception

import com.pms.common.dto.ApiResponse
import com.pms.common.dto.ErrorResponse
import com.pms.common.dto.FieldError
import org.slf4j.LoggerFactory
import org.springframework.dao.OptimisticLockingFailureException
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.MissingServletRequestParameterException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.HttpMediaTypeNotSupportedException
import org.springframework.web.HttpRequestMethodNotSupportedException
import org.springframework.web.method.annotation.HandlerMethodValidationException
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException
import org.springframework.web.servlet.resource.NoResourceFoundException

/**
 * 전역 예외 처리 핸들러
 */
@RestControllerAdvice
class GlobalExceptionHandler {

    private val logger = LoggerFactory.getLogger(GlobalExceptionHandler::class.java)

    /**
     * 비즈니스 예외 처리
     */
    @ExceptionHandler(BusinessException::class)
    fun handleBusinessException(e: BusinessException): ResponseEntity<ApiResponse<Unit>> {
        logger.warn("Business exception: ${e.errorCode.code} - ${e.message}")

        val errorResponse = ErrorResponse(
            code = e.errorCode.code,
            message = e.message ?: e.errorCode.message,
            details = e.details
        )

        return ResponseEntity
            .status(e.errorCode.status)
            .body(ApiResponse.error(errorResponse))
    }

    /**
     * 저장 시점의 낙관적 락 충돌 (@Version을 쓰는 Entity는 현재 Document뿐이다)
     */
    @ExceptionHandler(OptimisticLockingFailureException::class)
    fun handleOptimisticLockingFailure(e: OptimisticLockingFailureException): ResponseEntity<ApiResponse<Unit>> {
        val errorCode = ErrorCode.DOCUMENT_VERSION_CONFLICT
        logger.warn("Optimistic locking failure: ${e.message}")

        return ResponseEntity
            .status(errorCode.status)
            .body(ApiResponse.error(errorCode.code, errorCode.message))
    }

    /**
     * Bean Validation 검증 실패 (@Valid)
     */
    @ExceptionHandler(MethodArgumentNotValidException::class)
    fun handleMethodArgumentNotValid(e: MethodArgumentNotValidException): ResponseEntity<ApiResponse<Unit>> {
        logger.warn("Validation failed: ${e.bindingResult.fieldErrors.size} errors")

        val fieldErrors = e.bindingResult.fieldErrors.map {
            FieldError(
                field = it.field,
                // 비밀번호와 문서 본문(최대 10만 자 초과분)은 응답에 되돌려 보내지 않는다
                rejectedValue = if (it.field.contains("password", ignoreCase = true) || it.field == "content") {
                    null
                } else {
                    it.rejectedValue
                },
                message = it.defaultMessage ?: "Invalid value"
            )
        }

        val errorResponse = ErrorResponse(
            code = ErrorCode.INVALID_INPUT_VALUE.code,
            message = "입력값 검증에 실패했습니다",
            fieldErrors = fieldErrors
        )

        return ResponseEntity
            .status(HttpStatus.BAD_REQUEST)
            .body(ApiResponse.error(errorResponse))
    }

    /**
     * 파라미터 검증 실패 (@PathVariable, @RequestParam에 붙은 @Positive 등)
     */
    @ExceptionHandler(HandlerMethodValidationException::class)
    fun handleHandlerMethodValidation(e: HandlerMethodValidationException): ResponseEntity<ApiResponse<Unit>> {
        val fieldErrors = e.parameterValidationResults.flatMap { result ->
            result.resolvableErrors.map {
                FieldError(
                    field = result.methodParameter.parameterName ?: "parameter",
                    rejectedValue = result.argument,
                    message = it.defaultMessage ?: "Invalid value"
                )
            }
        }
        logger.warn("Parameter validation failed: ${fieldErrors.map { "${it.field}: ${it.message}" }}")

        val errorResponse = ErrorResponse(
            code = ErrorCode.INVALID_INPUT_VALUE.code,
            message = "입력값 검증에 실패했습니다",
            fieldErrors = fieldErrors
        )

        return ResponseEntity
            .status(HttpStatus.BAD_REQUEST)
            .body(ApiResponse.error(errorResponse))
    }

    /**
     * 요청 본문 역직렬화 실패
     * - 필수 필드 누락 / null (Kotlin non-null 파라미터)
     * - enum 허용 범위 밖의 값
     * - JSON 형식 오류
     * - "yyyy-MM-dd"가 아닌 날짜
     */
    @ExceptionHandler(HttpMessageNotReadableException::class)
    fun handleHttpMessageNotReadable(e: HttpMessageNotReadableException): ResponseEntity<ApiResponse<Unit>> {
        logger.warn("Request body not readable: ${e.mostSpecificCause.message}")

        val errorResponse = ErrorResponse(
            code = ErrorCode.INVALID_INPUT_VALUE.code,
            message = "요청 본문이 올바르지 않습니다. 필수 필드 누락, 허용되지 않는 값(enum), 날짜 형식(yyyy-MM-dd)을 확인해주세요"
        )

        return ResponseEntity
            .status(HttpStatus.BAD_REQUEST)
            .body(ApiResponse.error(errorResponse))
    }

    /**
     * 지원하지 않는 Content-Type (예: JSON 대신 form-urlencoded로 전송)
     */
    @ExceptionHandler(HttpMediaTypeNotSupportedException::class)
    fun handleHttpMediaTypeNotSupported(e: HttpMediaTypeNotSupportedException): ResponseEntity<ApiResponse<Unit>> {
        logger.warn("Unsupported media type: ${e.contentType}")

        val errorResponse = ErrorResponse(
            code = ErrorCode.UNSUPPORTED_MEDIA_TYPE.code,
            message = "지원하지 않는 Content-Type 입니다. application/json 으로 요청해주세요"
        )

        return ResponseEntity
            .status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
            .body(ApiResponse.error(errorResponse))
    }

    /**
     * 필수 파라미터 누락
     */
    @ExceptionHandler(MissingServletRequestParameterException::class)
    fun handleMissingServletRequestParameter(e: MissingServletRequestParameterException): ResponseEntity<ApiResponse<Unit>> {
        logger.warn("Missing parameter: ${e.parameterName}")

        val errorResponse = ErrorResponse(
            code = ErrorCode.MISSING_REQUEST_PARAMETER.code,
            message = "필수 파라미터 '${e.parameterName}'가 누락되었습니다"
        )

        return ResponseEntity
            .status(HttpStatus.BAD_REQUEST)
            .body(ApiResponse.error(errorResponse))
    }

    /**
     * 타입 불일치 (@PathVariable, @RequestParam)
     */
    @ExceptionHandler(MethodArgumentTypeMismatchException::class)
    fun handleMethodArgumentTypeMismatch(e: MethodArgumentTypeMismatchException): ResponseEntity<ApiResponse<Unit>> {
        logger.warn("Type mismatch: ${e.name} - expected ${e.requiredType?.simpleName}")

        val errorResponse = ErrorResponse(
            code = ErrorCode.INVALID_TYPE_VALUE.code,
            message = "파라미터 '${e.name}'의 타입이 올바르지 않습니다. ${e.requiredType?.simpleName} 타입이 필요합니다."
        )

        return ResponseEntity
            .status(HttpStatus.BAD_REQUEST)
            .body(ApiResponse.error(errorResponse))
    }

    /**
     * 존재하지 않는 경로
     */
    @ExceptionHandler(NoResourceFoundException::class)
    fun handleNoResourceFound(e: NoResourceFoundException): ResponseEntity<ApiResponse<Unit>> {
        logger.warn("No resource found: ${e.resourcePath}")

        return ResponseEntity
            .status(HttpStatus.NOT_FOUND)
            .body(ApiResponse.error(ErrorCode.NOT_FOUND.code, ErrorCode.NOT_FOUND.message))
    }

    /**
     * 지원하지 않는 HTTP 메서드
     */
    @ExceptionHandler(HttpRequestMethodNotSupportedException::class)
    fun handleMethodNotSupported(e: HttpRequestMethodNotSupportedException): ResponseEntity<ApiResponse<Unit>> {
        logger.warn("Method not supported: ${e.method}")

        return ResponseEntity
            .status(HttpStatus.METHOD_NOT_ALLOWED)
            .headers(e.headers) // Allow 헤더
            .body(ApiResponse.error(ErrorCode.METHOD_NOT_ALLOWED.code, ErrorCode.METHOD_NOT_ALLOWED.message))
    }

    /**
     * 기타 모든 예외
     */
    @ExceptionHandler(Exception::class)
    fun handleException(e: Exception): ResponseEntity<ApiResponse<Unit>> {
        logger.error("Unexpected error occurred", e)

        val errorResponse = ErrorResponse(
            code = ErrorCode.INTERNAL_SERVER_ERROR.code,
            message = "예상치 못한 오류가 발생했습니다"
        )

        return ResponseEntity
            .status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(ApiResponse.error(errorResponse))
    }
}