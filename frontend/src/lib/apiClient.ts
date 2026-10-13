import axios from 'axios';

const isDevelopment = import.meta.env.DEV;

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 5000,
});

apiClient.interceptors.request.use(
  (config) => {
    if (isDevelopment) {
      console.group('🚀 API Request');
      console.log('Method:', config.method?.toUpperCase());
      console.log('URL:', `${config.baseURL}${config.url}`);
      console.log('Headers:', config.headers);
      console.log('Data:', config.data);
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
  // TODO 추후 인증토큰 붙일때 수정 예정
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
      console.group('❌ API Response Error');
      console.log('Message:', error.message);
      console.log('Status:', error.response?.status);
      console.log('URL:', error.config?.url);
      console.log('Request Data:', error.config?.data);
      console.log('Response Data:', error.response?.data);
      console.log('Full Error:', error);
      console.groupEnd();
    }
    return Promise.reject(error);
  },
);
