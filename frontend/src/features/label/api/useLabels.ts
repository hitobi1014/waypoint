import { useQuery } from '@tanstack/react-query';
import type { Label } from '@/features/label/types.ts';

export const useLabels = () => {
  return useQuery({
    queryKey: ['labels'],
    queryFn: async () => {
      // TODO 추후 api 연결후 변경 예정
      // const response = await apiClient.get<Label[]>('/labels');
      // return response.data;

      // 임시 mock 데이터 사용
      const mockData: Label[] = [
        {
          id: 'bug',
          name: 'Bug',
          color: '#d73a4a',
          description: "Something isn't working",
        },
        {
          id: 'feature',
          name: 'Feature',
          color: '#0075ca',
          description: 'New feature or request',
        },
        {
          id: 'documentation',
          name: 'Documentation',
          color: '#0075ca',
          description: 'Improvements or additions to documentation',
        },
        {
          id: 'good-first-issue',
          name: 'Good first issue',
          color: '#7057ff',
          description: 'Good for newcomers',
        },
      ];
      return mockData;
    },
  });
};
