export interface ErrorCodeDefinition {
  readonly status: number;
  readonly code: string;
  readonly message: string;
}

const def = (status: number, code: string, message: string): ErrorCodeDefinition => ({ status, code, message });

/** 에러 코드 정의. 키 이름은 기존 Kotlin `ErrorCode` enum 과 같다. */
export const ErrorCode = {
  // 400 Bad Request
  INVALID_INPUT_VALUE: def(400, 'INVALID_INPUT', '입력값이 올바르지 않습니다'),
  INVALID_TYPE_VALUE: def(400, 'INVALID_TYPE', '타입이 올바르지 않습니다'),
  MISSING_REQUEST_PARAMETER: def(400, 'MISSING_PARAMETER', '필수 파라미터가 누락되었습니다'),
  SUBTASK_DEPTH_EXCEEDED: def(400, 'SUBTASK_DEPTH_EXCEEDED', '서브태스크의 하위 티켓은 만들 수 없습니다'),
  SUBTASK_DUE_DATE_AFTER_PARENT: def(
    400,
    'SUBTASK_DUE_DATE_AFTER_PARENT',
    '서브태스크의 마감일은 부모 티켓 마감일보다 늦을 수 없습니다',
  ),

  // 401 Unauthorized
  INVALID_CREDENTIALS: def(401, 'INVALID_CREDENTIALS', '아이디 또는 비밀번호가 올바르지 않습니다'),
  UNAUTHORIZED: def(401, 'UNAUTHORIZED', '인증이 필요합니다'),

  // 403 Forbidden
  FORBIDDEN: def(403, 'FORBIDDEN', '접근 권한이 없습니다'),
  CSRF_TOKEN_INVALID: def(403, 'CSRF_TOKEN_INVALID', 'CSRF 토큰이 없거나 올바르지 않습니다'),
  FEEDBACK_NOT_ACCEPTED: def(403, 'FEEDBACK_NOT_ACCEPTED', '지금은 의견을 받지 않습니다'),

  // 404 Not Found
  NOT_FOUND: def(404, 'NOT_FOUND', '요청한 경로를 찾을 수 없습니다'),
  ENTITY_NOT_FOUND: def(404, 'ENTITY_NOT_FOUND', '요청한 리소스를 찾을 수 없습니다'),
  PROJECT_NOT_FOUND: def(404, 'PROJECT_NOT_FOUND', '프로젝트를 찾을 수 없습니다'),
  TICKET_NOT_FOUND: def(404, 'TICKET_NOT_FOUND', '티켓을 찾을 수 없습니다'),
  MILESTONE_NOT_FOUND: def(404, 'MILESTONE_NOT_FOUND', '마일스톤을 찾을 수 없습니다'),
  LABEL_NOT_FOUND: def(404, 'LABEL_NOT_FOUND', '라벨을 찾을 수 없습니다'),
  DOCUMENT_NOT_FOUND: def(404, 'DOCUMENT_NOT_FOUND', '문서를 찾을 수 없습니다'),
  TECH_STACK_NOT_FOUND: def(404, 'TECH_STACK_NOT_FOUND', '기술스택을 찾을 수 없습니다'),
  CLOUD_ACCOUNT_NOT_FOUND: def(404, 'CLOUD_ACCOUNT_NOT_FOUND', '클라우드 계정을 찾을 수 없습니다'),
  CLOUD_USAGE_NOT_FOUND: def(404, 'CLOUD_USAGE_NOT_FOUND', '클라우드 항목을 찾을 수 없습니다'),
  FEEDBACK_NOT_FOUND: def(404, 'FEEDBACK_NOT_FOUND', '의견을 찾을 수 없습니다'),
  FEEDBACK_PHOTO_NOT_FOUND: def(404, 'FEEDBACK_PHOTO_NOT_FOUND', '사진을 찾을 수 없습니다'),
  FEEDBACK_CHANNEL_NOT_FOUND: def(404, 'FEEDBACK_CHANNEL_NOT_FOUND', '의견 받기를 먼저 켜 주세요'),

  // 405 Method Not Allowed
  METHOD_NOT_ALLOWED: def(405, 'METHOD_NOT_ALLOWED', '지원하지 않는 HTTP 메서드입니다'),

  // 409 Conflict
  DUPLICATE_RESOURCE: def(409, 'DUPLICATE_RESOURCE', '이미 존재하는 리소스입니다'),
  PROJECT_KEY_DUPLICATE: def(409, 'PROJECT_KEY_DUPLICATE', '이미 사용 중인 프로젝트 키입니다'),
  LABEL_NAME_DUPLICATE: def(409, 'LABEL_NAME_DUPLICATE', '이미 존재하는 라벨 이름입니다'),
  TECH_STACK_DUPLICATE: def(409, 'TECH_STACK_DUPLICATE', '이미 등록된 기술입니다'),
  DOCUMENT_VERSION_CONFLICT: def(
    409,
    'DOCUMENT_VERSION_CONFLICT',
    '다른 곳에서 먼저 수정된 문서입니다. 새로고침한 뒤 다시 저장해주세요',
  ),
  CLOUD_ACCOUNT_DUPLICATE: def(409, 'CLOUD_ACCOUNT_DUPLICATE', '이미 등록된 계정입니다'),
  CLOUD_ACCOUNT_IN_USE: def(409, 'CLOUD_ACCOUNT_IN_USE', '프로젝트에서 쓰는 계정은 삭제할 수 없습니다'),
  FEEDBACK_TICKET_EXISTS: def(409, 'FEEDBACK_TICKET_EXISTS', '이미 티켓으로 만든 의견입니다'),

  // 413 Payload Too Large
  PAYLOAD_TOO_LARGE: def(413, 'PAYLOAD_TOO_LARGE', '요청 본문이 너무 큽니다'),

  // 415 Unsupported Media Type
  UNSUPPORTED_MEDIA_TYPE: def(415, 'UNSUPPORTED_MEDIA_TYPE', '지원하지 않는 미디어 타입입니다'),

  // 429 Too Many Requests
  TOO_MANY_LOGIN_ATTEMPTS: def(
    429,
    'TOO_MANY_LOGIN_ATTEMPTS',
    '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해주세요',
  ),
  TOO_MANY_FEEDBACKS: def(429, 'TOO_MANY_FEEDBACKS', '의견을 너무 많이 보냈습니다. 잠시 후 다시 시도해주세요'),

  // 500 Internal Server Error
  INTERNAL_SERVER_ERROR: def(500, 'INTERNAL_ERROR', '서버 내부 오류가 발생했습니다'),

  // 502 Bad Gateway
  PHOTO_STORAGE_FAILED: def(
    502,
    'PHOTO_STORAGE_FAILED',
    '사진 저장소에 연결하지 못했습니다. 잠시 후 다시 시도해주세요',
  ),
} as const satisfies Record<string, ErrorCodeDefinition>;
