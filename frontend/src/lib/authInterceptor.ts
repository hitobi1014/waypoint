import axios, { type AxiosInstance } from 'axios';
import type { ApiResponse } from './api';

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    csrfRetried?: boolean;
  }
}

const ME_URL = '/auth/me';

let handleUnauthorized = () => {};

/** 세션이 끝났을 때 할 일을 등록한다 (QueryClient 를 아는 App 에서 연결) */
export const setUnauthorizedHandler = (handler: () => void) => {
  handleUnauthorized = handler;
};

export function attachAuthInterceptor(client: AxiosInstance) {
  client.interceptors.response.use(undefined, async (error: unknown) => {
    if (!axios.isAxiosError<ApiResponse<never>>(error)) {
      return Promise.reject(error);
    }
    const { config, response } = error;
    const code = response?.data?.error?.code;

    // CSRF 토큰이 어긋나면 /me 로 쿠키를 다시 받고 원래 요청을 한 번만 재시도한다
    if (code === 'CSRF_TOKEN_INVALID' && config && !config.csrfRetried) {
      config.csrfRetried = true;
      await client.get(ME_URL).catch(() => {}); // 401 이어도 쿠키는 발급된다
      return client.request(config);
    }

    // /me 의 401 은 "미로그인"이라는 정상 응답이라 useMe 가 직접 처리한다
    if (code === 'UNAUTHORIZED' && config?.url !== ME_URL) {
      handleUnauthorized();
    }
    return Promise.reject(error);
  });
}
