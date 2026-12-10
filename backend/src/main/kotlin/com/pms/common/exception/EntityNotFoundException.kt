package com.pms.common.exception

/**
 * 엔티티를 찾을 수 없을 때 발생하는 예외
 */
class EntityNotFoundException(
    errorCode: ErrorCode = ErrorCode.ENTITY_NOT_FOUND,
    customMessage: String? = null
) : BusinessException(errorCode, customMessage) {
    companion object {
        fun project(id: Long): EntityNotFoundException {
            return EntityNotFoundException(
                ErrorCode.PROJECT_NOT_FOUND,
                "프로젝트 ID: $id 를 찾을 수 없습니다"
            )
        }

        fun ticket(id: Long): EntityNotFoundException {
            return EntityNotFoundException(
                ErrorCode.TICKET_NOT_FOUND,
                "티켓 ID: $id 를 찾을 수 없습니다"
            )
        }

        fun milestone(id: Long): EntityNotFoundException {
            return EntityNotFoundException(
                ErrorCode.MILESTONE_NOT_FOUND,
                "마일스톤 ID: $id 를 찾을 수 없습니다"
            )
        }

        fun document(id: Long): EntityNotFoundException {
            return EntityNotFoundException(
                ErrorCode.DOCUMENT_NOT_FOUND,
                "문서 ID: $id 를 찾을 수 없습니다"
            )
        }

        fun techStack(id: Long): EntityNotFoundException {
            return EntityNotFoundException(
                ErrorCode.TECH_STACK_NOT_FOUND,
                "기술스택 ID: $id 를 찾을 수 없습니다"
            )
        }

        fun label(id: Long): EntityNotFoundException {
            return EntityNotFoundException(
                ErrorCode.LABEL_NOT_FOUND,
                "라벨 ID: $id 를 찾을 수 없습니다"
            )
        }
    }
}