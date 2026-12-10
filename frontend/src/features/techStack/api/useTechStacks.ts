import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateTechStackRequest,
  TechStack,
  TechStackSuggestion,
  UpdateTechStackRequest,
} from '@/features/techStack/types.ts';
import { api } from '@/lib/api.ts';

export const techStackKeys = {
  all: ['techStacks'] as const,
  list: (projectId: number) => ['techStacks', 'list', projectId] as const,
  suggestions: (projectId: number, query: string) =>
    ['techStacks', 'suggestions', projectId, query] as const,
};

/** 정렬은 서버가 한다 (분류 순, 분류 안에서는 등록 순) */
export const useTechStacks = (projectId: number) =>
  useQuery({
    queryKey: techStackKeys.list(projectId),
    queryFn: () => api.get<TechStack[]>(`/tech-stacks?projectId=${projectId}`),
  });

export const useTechStackSuggestions = (projectId: number, query: string) =>
  useQuery({
    queryKey: techStackKeys.suggestions(projectId, query),
    queryFn: () => {
      // %, _, & 같은 글자도 그대로 검색되도록 인코딩한다
      const params = new URLSearchParams({
        projectId: String(projectId),
        query,
      });
      return api.get<TechStackSuggestion[]>(
        `/tech-stacks/suggestions?${params}`,
      );
    },
    enabled: query !== '',
  });

// 목록과 자동완성(현재 프로젝트의 이름은 빠진다)을 함께 갱신한다
const useInvalidateTechStacks = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: techStackKeys.all });
};

export const useCreateTechStack = () => {
  const invalidate = useInvalidateTechStacks();
  return useMutation({
    mutationFn: (data: CreateTechStackRequest) =>
      api.post<TechStack>('/tech-stacks', data),
    onSuccess: invalidate,
  });
};

export const useUpdateTechStack = () => {
  const invalidate = useInvalidateTechStacks();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTechStackRequest }) =>
      api.patch<TechStack>(`/tech-stacks/${id}`, data),
    onSuccess: invalidate,
  });
};

export const useDeleteTechStack = () => {
  const invalidate = useInvalidateTechStacks();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/tech-stacks/${id}`),
    onSuccess: invalidate,
  });
};
