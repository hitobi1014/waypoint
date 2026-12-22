export interface FieldError {
  field: string;
  /** 거부된 값. 없으면 null 로 내려간다 */
  rejectedValue: unknown;
  message: string;
}

export interface ErrorResponse {
  /** 에러 코드 (예: "ENTITY_NOT_FOUND") */
  code: string;
  /** 사용자용 에러 메시지 */
  message: string;
  details?: Record<string, unknown>;
  fieldErrors?: FieldError[];
}

/**
 * 공통 API 응답 래퍼.
 * `null`/`undefined` 인 필드는 JSON 에서 빠진다 (기존 서버의 NON_NULL 규칙과 같다).
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ErrorResponse;
  /** epoch milliseconds */
  timestamp: number;
}

export function successResponse<T>(data: T | null | undefined, now: number): ApiResponse<T> {
  return data === null || data === undefined
    ? { success: true, timestamp: now }
    : { success: true, data, timestamp: now };
}

export function errorResponse(error: ErrorResponse, now: number): ApiResponse<never> {
  return { success: false, error, timestamp: now };
}
