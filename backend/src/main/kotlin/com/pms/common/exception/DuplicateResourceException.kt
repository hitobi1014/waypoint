package com.pms.common.exception

/**
 * 리소스 중복 예외
 */
class DuplicateResourceException(
    errorCode: ErrorCode = ErrorCode.DUPLICATE_RESOURCE,
    customMessage: String? = null
) : BusinessException(errorCode, customMessage) {
    companion object {
        fun labelName(name: String): DuplicateResourceException {
            return DuplicateResourceException(
                ErrorCode.LABEL_NAME_DUPLICATE,
                "라벨 이름 '$name'은 이미 존재합니다"
            )
        }
    }
}