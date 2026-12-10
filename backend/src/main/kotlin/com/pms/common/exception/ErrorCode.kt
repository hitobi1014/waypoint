package com.pms.common.exception

import org.springframework.http.HttpStatus

/**
 * 에러 코드 정의
 */
enum class ErrorCode(
    val status: HttpStatus,
    val code: String,
    val message: String
) {
    // 400 Bad Request
    INVALID_INPUT_VALUE(HttpStatus.BAD_REQUEST, "INVALID_INPUT", "입력값이 올바르지 않습니다"),
    INVALID_TYPE_VALUE(HttpStatus.BAD_REQUEST, "INVALID_TYPE", "타입이 올바르지 않습니다"),
    MISSING_REQUEST_PARAMETER(HttpStatus.BAD_REQUEST, "MISSING_PARAMETER", "필수 파라미터가 누락되었습니다"),
    SUBTASK_DEPTH_EXCEEDED(HttpStatus.BAD_REQUEST, "SUBTASK_DEPTH_EXCEEDED", "서브태스크의 하위 티켓은 만들 수 없습니다"),
    SUBTASK_DUE_DATE_AFTER_PARENT(
        HttpStatus.BAD_REQUEST,
        "SUBTASK_DUE_DATE_AFTER_PARENT",
        "서브태스크의 마감일은 부모 티켓 마감일보다 늦을 수 없습니다"
    ),

    // 401 Unauthorized
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "아이디 또는 비밀번호가 올바르지 않습니다"),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "인증이 필요합니다"),

    // 403 Forbidden
    FORBIDDEN(HttpStatus.FORBIDDEN, "FORBIDDEN", "접근 권한이 없습니다"),
    CSRF_TOKEN_INVALID(HttpStatus.FORBIDDEN, "CSRF_TOKEN_INVALID", "CSRF 토큰이 없거나 올바르지 않습니다"),

    // 404 Not Found
    NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "요청한 경로를 찾을 수 없습니다"),
    ENTITY_NOT_FOUND(HttpStatus.NOT_FOUND, "ENTITY_NOT_FOUND", "요청한 리소스를 찾을 수 없습니다"),
    PROJECT_NOT_FOUND(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "프로젝트를 찾을 수 없습니다"),
    TICKET_NOT_FOUND(HttpStatus.NOT_FOUND, "TICKET_NOT_FOUND", "티켓을 찾을 수 없습니다"),
    MILESTONE_NOT_FOUND(HttpStatus.NOT_FOUND, "MILESTONE_NOT_FOUND", "마일스톤을 찾을 수 없습니다"),
    LABEL_NOT_FOUND(HttpStatus.NOT_FOUND, "LABEL_NOT_FOUND", "라벨을 찾을 수 없습니다"),
    DOCUMENT_NOT_FOUND(HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "문서를 찾을 수 없습니다"),
    TECH_STACK_NOT_FOUND(HttpStatus.NOT_FOUND, "TECH_STACK_NOT_FOUND", "기술스택을 찾을 수 없습니다"),

    // 405 Method Not Allowed
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "METHOD_NOT_ALLOWED", "지원하지 않는 HTTP 메서드입니다"),

    // 409 Conflict
    DUPLICATE_RESOURCE(HttpStatus.CONFLICT, "DUPLICATE_RESOURCE", "이미 존재하는 리소스입니다"),
    LABEL_NAME_DUPLICATE(HttpStatus.CONFLICT, "LABEL_NAME_DUPLICATE", "이미 존재하는 라벨 이름입니다"),
    TECH_STACK_DUPLICATE(HttpStatus.CONFLICT, "TECH_STACK_DUPLICATE", "이미 등록된 기술입니다"),
    DOCUMENT_VERSION_CONFLICT(
        HttpStatus.CONFLICT,
        "DOCUMENT_VERSION_CONFLICT",
        "다른 곳에서 먼저 수정된 문서입니다. 새로고침한 뒤 다시 저장해주세요"
    ),

    // 429 Too Many Requests
    TOO_MANY_LOGIN_ATTEMPTS(
        HttpStatus.TOO_MANY_REQUESTS,
        "TOO_MANY_LOGIN_ATTEMPTS",
        "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해주세요"
    ),

    // 415 Unsupported Media Type
    UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_MEDIA_TYPE", "지원하지 않는 미디어 타입입니다"),

    // 500 Internal Server Error
    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "서버 내부 오류가 발생했습니다");

    /**
     * 커스텀 메시지로 ErrorCode 생성
     */
    fun withMessage(customMessage: String): ErrorCodeWithMessage {
        return ErrorCodeWithMessage(this, customMessage)
    }
}

/**
 * 커스텀 메시지를 가진 에러 코드
 */
data class ErrorCodeWithMessage(
    val errorCode: ErrorCode,
    val customMessage: String
) {
    val status: HttpStatus get() = errorCode.status
    val code: String get() = errorCode.code
}