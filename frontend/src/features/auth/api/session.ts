import type { QueryClient } from '@tanstack/react-query';

export const ME_QUERY_KEY = ['auth', 'me'] as const;

/** 사용자 상태를 비우고, 로그인 중에 받아 둔 데이터도 지운다 */
export const clearSession = (queryClient: QueryClient) => {
  queryClient.setQueryData(ME_QUERY_KEY, null);
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== ME_QUERY_KEY[0],
  });
};
