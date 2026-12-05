import axios from 'axios';
import { apiClient } from './apiClient';

/**
 * 백엔드 ApiResponse 래퍼 구조
 * 값이 없는 data, error, details, fieldErrors는 키 자체가 내려오지 않는다.
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T; // 성공 시
  error?: ErrorResponse; // 실패 시
  timestamp: number; // epoch ms
}

export interface ErrorResponse {
  code: string;
  message: string; // 사용자에게 보여줄 수 있는 한글 메시지
  details?: Record<string, unknown>;
  fieldErrors?: FieldError[];
}

export interface FieldError {
  field: string;
  rejectedValue: unknown;
  message: string;
}

const REQUEST_FAILURE_MESSAGE = '요청 처리 중 오류가 발생했습니다';
const NETWORK_FAILURE_MESSAGE = '네트워크 오류가 발생했습니다';

/** 백엔드가 아니라 프론트가 붙이는 코드: 성공 상태인데 약속한 JSON 형태가 아니다 */
const INVALID_RESPONSE_CODE = 'INVALID_RESPONSE';

/** 앞단(Vercel, Render)이 백엔드의 응답을 받지 못했을 때의 상태 코드 */
const GATEWAY_ERROR_STATUSES = [502, 503, 504];

/**
 * API 에러 클래스
 * status는 응답을 받은 경우 본문 형태와 상관없이 채워진다. (401은 status로 판단)
 */
export class ApiError extends Error {
  status?: number;
  code?: string;
  details?: Record<string, unknown>;
  fieldErrors?: FieldError[];

  constructor(
    message: string,
    status?: number,
    error?: Partial<ErrorResponse>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = error?.code;
    this.details = error?.details;
    this.fieldErrors = error?.fieldErrors;
  }
}

/**
 * 서버가 잠들었거나 기동 중이라 잠시 뒤 다시 시도할 만한 에러인지 판단한다.
 * 401 같은 백엔드의 정상 응답과 500(서버 버그)은 해당하지 않는다.
 */
export function isServerWakingError(error: unknown) {
  if (!(error instanceof ApiError)) return false;
  // 응답 자체가 없음 (네트워크 오류, 타임아웃)
  if (error.status === undefined) return true;

  return (
    GATEWAY_ERROR_STATUSES.includes(error.status) ||
    error.code === INVALID_RESPONSE_CODE
  );
}

/** 어떤 에러든 ApiError로 변환한다 */
function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  // 응답이 없는 경우 (네트워크 오류, 타임아웃 등)
  if (!axios.isAxiosError<ApiResponse<never>>(error) || !error.response) {
    return new ApiError(NETWORK_FAILURE_MESSAGE);
  }

  // 401이나 프록시 오류는 본문이 약속한 형태가 아닐 수 있어 optional로 읽는다
  const { status, data } = error.response;
  const body = data?.error;

  return new ApiError(
    body?.message || REQUEST_FAILURE_MESSAGE,
    status,
    body,
  );
}

/**
 * API 요청 래퍼 함수
 * ApiResponse<T> 구조를 자동으로 언래핑하여 data만 반환
 *
 * @throws {ApiError} API 요청 실패 시
 */
async function request<T>(
  method: 'get' | 'post' | 'put' | 'delete' | 'patch',
  url: string,
  data?: unknown,
  config?: Record<string, unknown>,
): Promise<T> {
  try {
    const response = await apiClient.request<ApiResponse<T>>({
      method,
      url,
      data,
      ...config,
    });

    // 204 No Content: 본문이 없으므로 ApiResponse 언래핑 없이 종료
    if (response.status === 204) {
      return undefined as T;
    }

    const apiResponse = response.data;

    // 2xx 인데 HTML 안내 페이지 등이 온 경우
    if (typeof apiResponse?.success !== 'boolean') {
      throw new ApiError(REQUEST_FAILURE_MESSAGE, response.status, {
        code: INVALID_RESPONSE_CODE,
      });
    }

    // success가 false인 경우 에러 처리
    if (!apiResponse.success) {
      throw new ApiError(
        apiResponse.error?.message || REQUEST_FAILURE_MESSAGE,
        response.status,
        apiResponse.error,
      );
    }

    // data만 반환 (언래핑). 본문 없는 성공은 위의 204에서 걸러진다
    return apiResponse.data as T;
  } catch (error: unknown) {
    throw toApiError(error);
  }
}

/**
 * API 요청 편의 메서드
 *
 * @example
 * const project = await api.post<Project>('/projects', { name: '프로젝트' });
 * const projects = await api.get<Project[]>('/projects');
 */
export const api = {
  /**
   * GET 요청
   */
  get: <T>(url: string, config?: Record<string, unknown>) =>
    request<T>('get', url, undefined, config),

  /**
   * POST 요청
   */
  post: <T>(url: string, data?: unknown, config?: Record<string, unknown>) =>
    request<T>('post', url, data, config),

  /**
   * PUT 요청
   */
  put: <T>(url: string, data?: unknown, config?: Record<string, unknown>) =>
    request<T>('put', url, data, config),

  /**
   * PATCH 요청
   */
  patch: <T>(url: string, data?: unknown, config?: Record<string, unknown>) =>
    request<T>('patch', url, data, config),

  /**
   * DELETE 요청
   */
  delete: <T = void>(url: string, config?: Record<string, unknown>) =>
    request<T>('delete', url, undefined, config),
};
