import { useQuery } from '@tanstack/react-query';

const fetchLatestBuild = async () => {
  const response = await fetch('/version.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('최신 버전을 확인하지 못했습니다');
  const { buildId } = (await response.json()) as { buildId?: unknown };
  if (typeof buildId !== 'string') {
    throw new Error('최신 버전을 확인하지 못했습니다');
  }
  return buildId;
};

/** 서버에 배포된 최신 빌드. 화면을 열 때와 앱으로 돌아올 때마다 다시 확인한다 */
export const useLatestBuild = () =>
  useQuery({
    queryKey: ['app', 'latest-build'],
    queryFn: fetchLatestBuild,
    staleTime: 0,
  });
