/**
 * 길이는 UTF-16 코드 유닛 기준이다 (JavaScript `string.length` 와 같고,
 * 프론트와 기존 Kotlin 서버의 기준과도 같다). 이모지는 보통 2글자로 센다.
 */
export const ValidationLimits = {
  /** 프로젝트, 티켓, 마일스톤 설명(마크다운 원문) */
  DESCRIPTION_MAX_LENGTH: 5000,
  DOCUMENT_TITLE_MAX_LENGTH: 200,
  /** 문서 본문(마크다운 원문) */
  DOCUMENT_CONTENT_MAX_LENGTH: 100_000,
  TECH_STACK_NAME_MAX_LENGTH: 100,
  TECH_STACK_VERSION_MAX_LENGTH: 50,
  TECH_STACK_DESCRIPTION_MAX_LENGTH: 200,
  MASCOT_NAME_MAX_LENGTH: 20,
  FEEDBACK_CONTENT_MAX_LENGTH: 1000,
  /** 화면 이름, 앱 버전, OS, 기기 */
  FEEDBACK_META_MAX_LENGTH: 100,
  /** 사진(JPEG) 원본 크기 */
  FEEDBACK_PHOTO_MAX_BYTES: 2 * 1024 * 1024,
} as const;

export const ValidationMessages = {
  TICKET_ID_POSITIVE: '티켓ID는 1 이상이어야 합니다.',
  PROJECT_ID_POSITIVE: '프로젝트ID는 1 이상이어야 합니다.',
  FEEDBACK_ID_POSITIVE: '의견ID는 1 이상이어야 합니다.',
} as const;
