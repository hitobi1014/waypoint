import type { FieldError } from '../dto/api-response.js';
import type { ErrorCodeDefinition } from './error-code.js';
import { ErrorCode } from './error-code.js';

export interface BusinessExceptionOptions {
  /** 기본 메시지 대신 내려줄 메시지 */
  customMessage?: string;
  details?: Record<string, unknown>;
  fieldErrors?: FieldError[];
}

/** 비즈니스 로직 예외의 기본 클래스. 전역 필터가 `errorCode.status` 로 응답한다. */
export class BusinessException extends Error {
  readonly details?: Record<string, unknown>;
  readonly fieldErrors?: FieldError[];

  constructor(
    readonly errorCode: ErrorCodeDefinition,
    options: BusinessExceptionOptions = {},
  ) {
    super(options.customMessage ?? errorCode.message);
    this.name = new.target.name;
    this.details = options.details;
    this.fieldErrors = options.fieldErrors;
  }
}

/** 엔티티를 찾을 수 없을 때 */
export class EntityNotFoundException extends BusinessException {
  constructor(errorCode: ErrorCodeDefinition = ErrorCode.ENTITY_NOT_FOUND, customMessage?: string) {
    super(errorCode, { customMessage });
  }

  static project(id: number) {
    return new EntityNotFoundException(ErrorCode.PROJECT_NOT_FOUND, `프로젝트 ID: ${id} 를 찾을 수 없습니다`);
  }
  static ticket(id: number) {
    return new EntityNotFoundException(ErrorCode.TICKET_NOT_FOUND, `티켓 ID: ${id} 를 찾을 수 없습니다`);
  }
  static milestone(id: number) {
    return new EntityNotFoundException(ErrorCode.MILESTONE_NOT_FOUND, `마일스톤 ID: ${id} 를 찾을 수 없습니다`);
  }
  static document(id: number) {
    return new EntityNotFoundException(ErrorCode.DOCUMENT_NOT_FOUND, `문서 ID: ${id} 를 찾을 수 없습니다`);
  }
  static techStack(id: number) {
    return new EntityNotFoundException(ErrorCode.TECH_STACK_NOT_FOUND, `기술스택 ID: ${id} 를 찾을 수 없습니다`);
  }
  static feedback(id: number) {
    return new EntityNotFoundException(ErrorCode.FEEDBACK_NOT_FOUND, `의견 ID: ${id} 를 찾을 수 없습니다`);
  }
  static cloudAccount(id: number) {
    return new EntityNotFoundException(ErrorCode.CLOUD_ACCOUNT_NOT_FOUND, `계정 ID: ${id} 를 찾을 수 없습니다`);
  }
  static cloudUsage(id: number) {
    return new EntityNotFoundException(ErrorCode.CLOUD_USAGE_NOT_FOUND, `클라우드 항목 ID: ${id} 를 찾을 수 없습니다`);
  }
  static label(id: number) {
    return new EntityNotFoundException(ErrorCode.LABEL_NOT_FOUND, `라벨 ID: ${id} 를 찾을 수 없습니다`);
  }
}

/** 리소스 중복 */
export class DuplicateResourceException extends BusinessException {
  constructor(errorCode: ErrorCodeDefinition = ErrorCode.DUPLICATE_RESOURCE, customMessage?: string) {
    super(errorCode, { customMessage });
  }

  static projectKey(key: string) {
    return new DuplicateResourceException(ErrorCode.PROJECT_KEY_DUPLICATE, `이미 사용 중인 프로젝트 키입니다: ${key}`);
  }
  static techStackName(name: string) {
    return new DuplicateResourceException(ErrorCode.TECH_STACK_DUPLICATE, `이미 등록된 기술입니다: ${name}`);
  }
  static cloudAccount(platform: string, login: string) {
    return new DuplicateResourceException(
      ErrorCode.CLOUD_ACCOUNT_DUPLICATE,
      `${platform}에 이미 등록된 계정입니다: ${login}`,
    );
  }
  static labelName(name: string) {
    return new DuplicateResourceException(ErrorCode.LABEL_NAME_DUPLICATE, `라벨 이름 '${name}'은 이미 존재합니다`);
  }
}

/** 입력값 검증 실패 (400 INVALID_INPUT) */
export class InvalidInputException extends BusinessException {
  constructor(customMessage?: string, details?: Record<string, unknown>) {
    super(ErrorCode.INVALID_INPUT_VALUE, { customMessage, details });
  }
}

/** 인증 실패 (401 UNAUTHORIZED) */
export class UnauthorizedException extends BusinessException {
  constructor(customMessage?: string) {
    super(ErrorCode.UNAUTHORIZED, { customMessage });
  }
}
