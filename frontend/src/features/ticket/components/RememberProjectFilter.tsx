import { useEffect, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useProjects } from '@/features/project/api/useProjects.ts';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import { useTicketUIStore } from '@/features/ticket/store.ts';

/**
 * 티켓 목록의 프로젝트 필터를 기억한다.
 * 필터의 기준은 URL(?projectId=)이고, 파라미터 없이 들어오면 마지막으로 본 프로젝트의 URL 로 바꾼다.
 */
export const RememberProjectFilter = ({
  children,
}: {
  children: ReactNode;
}) => {
  const projectId = useProjectIdParam();
  const { lastProjectId, setLastProjectId } = useTicketUIStore();
  const { data: projects, isFetching } = useProjects();

  // 삭제된 프로젝트는 기억에서 지운다. 목록을 다시 받는 중에는 판단하지 않는다
  const isMissing =
    projectId !== undefined &&
    !isFetching &&
    projects !== undefined &&
    !projects.some((project) => project.id === projectId);

  useEffect(() => {
    if (projectId !== undefined) setLastProjectId(projectId);
  }, [projectId, setLastProjectId]);

  useEffect(() => {
    if (isMissing) setLastProjectId(undefined);
  }, [isMissing, setLastProjectId]);

  if (isMissing) return <Navigate to="/tickets" replace />;

  // 목록을 그리기 전에 옮겨야 전체 티켓을 한 번 더 조회하지 않는다
  if (projectId === undefined && lastProjectId !== undefined) {
    return <Navigate to={`/tickets?projectId=${lastProjectId}`} replace />;
  }

  return children;
};
