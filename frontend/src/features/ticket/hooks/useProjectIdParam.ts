import { useSearchParams } from 'react-router-dom';

// URL 쿼리(?projectId=)의 프로젝트 필터 값. 없거나 숫자가 아니면 undefined(전체 프로젝트)
export const useProjectIdParam = (): number | undefined => {
  const [searchParams] = useSearchParams();
  const value = Number(searchParams.get('projectId'));

  return Number.isInteger(value) && value > 0 ? value : undefined;
};
