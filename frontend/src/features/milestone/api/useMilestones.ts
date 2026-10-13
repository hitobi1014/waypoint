import { useQuery } from '@tanstack/react-query';
import type { Milestone } from '@/features/milestone/types.ts';

export const useMilestones = (projectId: string) => {
  return useQuery({
    queryKey: ['milestones', projectId],
    queryFn: async () => {
      // TODO 추후 api 연결 후 변경 예정
      // const response = await apiClient.get<Milestone[]>(
      //   `/api/projects/${projectId}/milestones`,
      // );
      // return response.data;

      // 임시 mock 반환
      const mockData: Milestone[] = [
        { name: 'Milestone 1', id: 'milestones-1', projectId: projectId },
        { name: 'Milestone 2', id: 'milestones-2', projectId: projectId },
        { name: 'Milestone 3', id: 'milestones-3', projectId: projectId },
      ];
      return mockData;
    },
    enabled: !!projectId, // project Id있을때만 실행 -> 없을 수가 없음
  });
};
