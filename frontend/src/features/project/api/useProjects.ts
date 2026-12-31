import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  Project,
  ProjectDetail,
  ProjectListItem,
} from '@/features/project/types.ts';
import type { CreateProjectSchema } from '@/features/project/schemas/projectSchema.ts';
import { invalidatePlayer } from '@/features/player/api/playerQueries.ts';
import { api } from '@/lib/api';
import { toApiDate } from '@/utils/dateUtils.ts';

export function useProjects() {
  return useQuery<ProjectListItem[]>({
    queryKey: ['projects'],
    queryFn: () => api.get<ProjectListItem[]>('/projects'),
  });
}

/**
 * 프로젝트 상세 조회 (통계, 마일스톤, 티켓 요약 포함)
 */
export function useProject(id: number | undefined) {
  return useQuery<ProjectDetail>({
    queryKey: ['projects', id],
    queryFn: () => api.get<ProjectDetail>(`/projects/${id}`),
    enabled: !!id,
  });
}

/**
 * 프로젝트 생성 API
 */
export async function createProject(
  data: CreateProjectSchema,
): Promise<Project> {
  return api.post<Project>('/projects', {
    key: data.key,
    name: data.name,
    startDate: toApiDate(data.startDate),
    dueDate: toApiDate(data.dueDate),
    description: data.description || null,
    status: data.status,
    repoUrl: data.repoUrl,
    repoOwner: data.repoOwner,
    repoName: data.repoName,
  });
}

/**
 * 프로젝트 수정 API. 키는 바꿀 수 없어 보내지 않는다
 */
export async function updateProject(
  id: number,
  data: CreateProjectSchema,
): Promise<Project> {
  return api.patch<Project>(`/projects/${id}`, {
    name: data.name,
    startDate: toApiDate(data.startDate),
    dueDate: toApiDate(data.dueDate),
    description: data.description || null,
    status: data.status,
    repoUrl: data.repoUrl,
    repoOwner: data.repoOwner,
    repoName: data.repoName,
  });
}

/**
 * 프로젝트 삭제 API
 */
export async function deleteProject(id: number): Promise<void> {
  return api.delete<void>(`/projects/${id}`);
}

/**
 * 프로젝트 생성 Mutation Hook
 */
export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      invalidatePlayer(queryClient);
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

/**
 * 프로젝트 수정 Mutation Hook
 */
export function useUpdateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CreateProjectSchema }) =>
      updateProject(id, data),
    // Promise 를 반환하면 다시 받은 뒤에 mutateAsync 가 끝나, 이동한 상세가 옛 값으로 깜빡이지 않는다
    onSuccess: (_, variables) => {
      invalidatePlayer(queryClient);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['projects', variables.id] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
      ]);
    },
  });
}

/**
 * 프로젝트 삭제 Mutation Hook
 */
export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteProject,
    onSuccess: (_, id) => {
      invalidatePlayer(queryClient);
      // 삭제된 프로젝트의 캐시는 다시 받지 않고 버린다 (다시 받으면 404 에러가 잠깐 보인다)
      queryClient.removeQueries({ queryKey: ['projects', id] });
      queryClient.removeQueries({ queryKey: ['milestones', id] });
      queryClient.removeQueries({ queryKey: ['documents'] });
      queryClient.removeQueries({ queryKey: ['techStacks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'], exact: true });
      // 프로젝트에 속한 티켓도 함께 지워지므로 티켓 목록을 갱신한다
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
}
