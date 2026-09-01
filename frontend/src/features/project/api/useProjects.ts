import { useQuery } from '@tanstack/react-query';
import type { Project } from '@/features/project/types.ts';
import { mockProjects } from '@/features/project/mocks/projects.ts';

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
