package com.pms.auth.security

/**
 * 프론트의 /login?error= 로 전달하는 값. 이 목록 밖의 문자열은 리다이렉트 주소에 넣지 않는다.
 */
enum class OAuthErrorCode(val value: String) {
    ACCESS_DENIED("access_denied"),
    NOT_ALLOWED("not_allowed"),
    INVALID_STATE("invalid_state"),
    GITHUB_ERROR("github_error"),
    SERVER_ERROR("server_error");

    companion object {
        /** Spring Security / GitHub의 에러 코드를 프론트용 코드로 바꾼다 */
        fun from(oauthErrorCode: String?): OAuthErrorCode = when (oauthErrorCode) {
            ACCESS_DENIED.value -> ACCESS_DENIED
            NOT_ALLOWED.value -> NOT_ALLOWED
            "authorization_request_not_found" -> INVALID_STATE
            "invalid_token_response", "invalid_user_info_response", "redirect_uri_mismatch" -> GITHUB_ERROR
            else -> SERVER_ERROR
        }
    }
}
