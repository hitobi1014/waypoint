import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 5000,
});

apiClient.interceptors.response.use((config) => {
  // TODO 추후 인증토큰 붙일때 수정 예정
  return config;
});

apiClient.interceptors.request.use(
  (res) => res,
  (error) => {
    return Promise.reject(error);
  },
);
