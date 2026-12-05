import axios from 'axios';
import { attachAuthInterceptor } from './authInterceptor';

const isDevelopment = import.meta.env.DEV;

// 비밀번호가 담긴 요청 본문은 개발 콘솔에도 남기지 않는다
const isSecretRequest = (url?: string) => url === '/auth/test-login';
const HIDDEN = '(숨김)';

export const apiClient = axios.create({
  // 같은 origin 의 상대 경로 (로컬은 Vite 프록시가 백엔드로 넘긴다)
  baseURL: '/api',
  // 무료 플랜 백엔드의 느린 응답을 감안한다. 기동(약 3분)은 재시도로 기다린다
  timeout: 15_000,
  // 서버가 내려준 XSRF-TOKEN 쿠키 값을 변경 요청의 헤더로 되돌려 보낸다
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

apiClient.interceptors.request.use(
  (config) => {
    if (isDevelopment) {
      console.group('🚀 API Request');
      console.log('Method:', config.method?.toUpperCase());
      console.log('URL:', `${config.baseURL}${config.url}`);
      console.log('Headers:', config.headers);
      console.log('Data:', isSecretRequest(config.url) ? HIDDEN : config.data);
      console.log('Params:', config.params);
      console.log('Timeout:', config.timeout);
      console.groupEnd();
    }
    return config;
  },
  (error) => {
    if (isDevelopment) {
      console.error('❌ [API Request Error]', error);
    }
    return Promise.reject(error);
  },
);

apiClient.interceptors.response.use(
  (response) => {
    if (isDevelopment) {
      console.group('✅ API Response Success');
      console.log('Status:', response.status, response.statusText);
      console.log('URL:', response.config.url);
      console.log('Data:', response.data);
      console.log('Headers:', response.headers);
      console.groupEnd();
    }
    return response;
  },
  (error) => {
    if (isDevelopment) {
      const secret = isSecretRequest(error.config?.url);
      console.group('❌ API Response Error');
      console.log('Message:', error.message);
      console.log('Status:', error.response?.status);
      console.log('URL:', error.config?.url);
      console.log('Request Data:', secret ? HIDDEN : error.config?.data);
      console.log('Response Data:', error.response?.data);
      // 에러 객체에는 요청 본문(config.data)이 들어 있다
      if (!secret) console.log('Full Error:', error);
      console.groupEnd();
    }
    return Promise.reject(error);
  },
);

// 로깅 다음에 등록한다: CSRF 재시도와 401 처리
attachAuthInterceptor(apiClient);
