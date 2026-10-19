import { apiClient } from './apiClient';

/**
 * 백엔드 ApiResponse 래퍼 구조
 */
interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

/**
 * API 에러 클래스
 */
export class ApiError extends Error {
  status?: number;
  code?: string;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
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

    // success가 false인 경우 에러 처리
    if (!apiResponse.success) {
      throw new ApiError(
        apiResponse.error || apiResponse.message || 'API 요청 실패',
        response.status,
      );
    }

    // data만 반환 (언래핑)
    return apiResponse.data;
  } catch (error: unknown) {
    // axios 에러 처리
    if (
      error &&
      typeof error === 'object' &&
      'response' in error &&
      error.response &&
      typeof error.response === 'object' &&
      'data' in error.response
    ) {
      const errorData = error.response.data as Record<string, unknown>;
      const status =
        'status' in error.response ? (error.response.status as number) : undefined;

      // 백엔드 에러 응답 구조 처리
      if (errorData.error || errorData.message) {
        throw new ApiError(
          (errorData.error as string) ||
            (errorData.message as string) ||
            '알 수 없는 오류',
          status,
          errorData.code as string | undefined,
        );
      }
    }

    // ApiError는 그대로 던짐
    if (error instanceof ApiError) {
      throw error;
    }

    // 네트워크 에러 등
    const message =
      error && typeof error === 'object' && 'message' in error
        ? (error.message as string)
        : '네트워크 오류가 발생했습니다';

    throw new ApiError(message);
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
