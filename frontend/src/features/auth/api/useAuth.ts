import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api.ts';
import { clearSession, ME_QUERY_KEY } from '@/features/auth/api/session.ts';
import {
  createWakeRetry,
  WAKE_RETRY_DELAY_MS,
} from '@/features/auth/api/wakeRetry.ts';
import type { AuthUser, TestLoginRequest } from '@/features/auth/types.ts';

/** 미로그인(401)은 에러가 아니라 null 이다 */
const fetchMe = async (): Promise<AuthUser | null> => {
  try {
    return await api.get<AuthUser>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
};

const retryMe = createWakeRetry();

export const useMe = () =>
  useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: fetchMe,
    retry: retryMe,
    retryDelay: WAKE_RETRY_DELAY_MS,
  });

export const useTestLogin = () => {
  const queryClient = useQueryClient();

  return useMutation<AuthUser, ApiError, TestLoginRequest>({
    mutationFn: (data) => api.post<AuthUser>('/auth/test-login', data),
    onSuccess: (user) => queryClient.setQueryData(ME_QUERY_KEY, user),
    gcTime: 0, // 비밀번호가 담긴 변수를 캐시에 남기지 않는다
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await api.post<void>('/auth/logout');
      // 다음 변경 요청에 쓸 XSRF 쿠키를 새로 받는다 (실패해도 로그아웃은 끝났다)
      await fetchMe().catch(() => null);
    },
    onSuccess: () => clearSession(queryClient),
  });
};
