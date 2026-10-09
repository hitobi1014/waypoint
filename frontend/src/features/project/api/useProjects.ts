import { useQuery } from '@tanstack/react-query';
import type { Project, ProjectDetail } from '@/features/project/types.ts';
import { mockProjects } from '@/features/project/mocks/projects.ts';
import { mockProjectDetails } from '@/features/project/mocks/projectDetail.ts';
import type { CreateProjectSchema } from '@/features/project/schemas/projectSchema.ts';
import { apiClient } from '@/lib/apiClient.ts';

export function useProjects() {
  return useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => {
      // TODO: 실제 API 구현시 fetch로 교체 예정
      // const response = await fetch('http://localhost:3000/api/projects');
      // return response.json();

      return mockProjects;
    },
  });
}

export function useProject(id: string | undefined) {
  return useQuery<ProjectDetail>({
    queryKey: ['projects', id],
    queryFn: async () => {
      // TODO API 구현시 교체
      // const response = await fetch(`http://localhost:3000/api/projects/${id}`);
      // if(!response.ok) throw new Error('Failed to fetch project`);
      // return response.json();

      const project = mockProjectDetails[id!];
      if (!project)
        throw new Error(`Project 아이디를 찾을 수 없습니다 id: [${id}]`);
      return project;
    },
    enabled: !!id, // id가 존재할 때만 쿼리 실행 (옵셔널 param 대응)
  });
}

export async function createProject(
  data: CreateProjectSchema,
): Promise<Project> {
  const response = await apiClient.post<Project>('/projects', {
    name: data.name,
    startDate: data.startDate?.toISOString(),
    dueDate: data.dueDate?.toISOString(),
    description: data.description,
    status: data.status,
    repoUrl: data.repoUrl,
    repoOwner: data.repoOwner,
    repoName: data.repoName,
  });
  return response.data;
}
