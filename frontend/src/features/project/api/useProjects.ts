import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  Project,
  ProjectDetail,
  ProjectListItem,
} from '@/features/project/types.ts';
import type { CreateProjectSchema } from '@/features/project/schemas/projectSchema.ts';
import { api } from '@/lib/api';

export function useProjects() {
  return useQuery<ProjectListItem[]>({
    queryKey: ['projects'],
    queryFn: () => api.get<ProjectListItem[]>('/projects'),
  });
}

export function useProject(id: string | undefined) {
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
    name: data.name,
    startDate: data.startDate?.toISOString(),
    dueDate: data.dueDate?.toISOString(),
    description: data.description,
    status: data.status,
    repoUrl: data.repoUrl,
    repoOwner: data.repoOwner,
    repoName: data.repoName,
  });
}

/**
 * 프로젝트 수정 API
 */
export async function updateProject(
  id: string,
  data: CreateProjectSchema,
): Promise<Project> {
  return api.put<Project>(`/projects/${id}`, {
    name: data.name,
    startDate: data.startDate?.toISOString(),
    dueDate: data.dueDate?.toISOString(),
    description: data.description,
    status: data.status,
    repoUrl: data.repoUrl,
    repoOwner: data.repoOwner,
    repoName: data.repoName,
  });
}

/**
 * 프로젝트 삭제 API
 */
export async function deleteProject(id: string): Promise<void> {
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
    mutationFn: ({ id, data }: { id: string; data: CreateProjectSchema }) =>
      updateProject(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
