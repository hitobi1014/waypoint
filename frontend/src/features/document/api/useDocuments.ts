import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateDocumentRequest,
  DocumentDetail,
  DocumentListItem,
  UpdateDocumentRequest,
} from '@/features/document/types.ts';
import { invalidatePlayer } from '@/features/player/api/playerQueries.ts';
import { api } from '@/lib/api.ts';

export const documentKeys = {
  all: ['documents'] as const,
  lists: ['documents', 'list'] as const,
  list: (projectId: number, milestoneId?: number) =>
    ['documents', 'list', projectId, milestoneId ?? null] as const,
  detail: (id: number | undefined) => ['documents', 'detail', id] as const,
};

/** 정렬은 서버가 한다 (고정 문서 먼저, 나머지는 최근 수정순) */
export const useDocuments = (projectId: number, milestoneId?: number) =>
  useQuery({
    queryKey: documentKeys.list(projectId, milestoneId),
    queryFn: () => {
      const query = milestoneId ? `&milestoneId=${milestoneId}` : '';
      return api.get<DocumentListItem[]>(
        `/documents?projectId=${projectId}${query}`,
      );
    },
  });

export const useDocument = (
  id: number | undefined,
  options?: { refetchOnMount: 'always' },
) =>
  useQuery({
    queryKey: documentKeys.detail(id),
    queryFn: () => api.get<DocumentDetail>(`/documents/${id}`),
    enabled: !!id,
    ...options,
  });

export const useCreateDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateDocumentRequest) =>
      api.post<DocumentDetail>('/documents', data),
    onSuccess: (document) => {
      queryClient.setQueryData(documentKeys.detail(document.id), document);
      invalidatePlayer(queryClient);
      // 프로젝트 상세의 문서 수
      queryClient.invalidateQueries({
        queryKey: ['projects', document.projectId],
      });
      return queryClient.invalidateQueries({ queryKey: documentKeys.lists });
    },
  });
};

export const useUpdateDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateDocumentRequest }) =>
      api.patch<DocumentDetail>(`/documents/${id}`, data),
    onSuccess: (document) => {
      // 응답의 version 이 다음 저장의 기준이다
      queryClient.setQueryData(documentKeys.detail(document.id), document);
      return queryClient.invalidateQueries({ queryKey: documentKeys.lists });
    },
  });
};

export const useToggleDocumentPin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, pinned }: { id: number; pinned: boolean }) =>
      pinned
        ? api.put<DocumentDetail>(`/documents/${id}/pin`)
        : api.delete<DocumentDetail>(`/documents/${id}/pin`),
    onSuccess: (document) => {
      queryClient.setQueryData(documentKeys.detail(document.id), document);
      return queryClient.invalidateQueries({ queryKey: documentKeys.lists });
    },
  });
};

export const useDeleteDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id }: { id: number; projectId: number }) =>
      api.delete<void>(`/documents/${id}`),
    onSuccess: (_, { id, projectId }) => {
      invalidatePlayer(queryClient);
      // 지운 문서는 다시 받지 않고 버린다
      queryClient.removeQueries({ queryKey: documentKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
      return queryClient.invalidateQueries({ queryKey: documentKeys.lists });
    },
  });
};

/** 삭제 직후 실행 취소. 삭제된 문서 목록은 없어서 id 를 아는 때만 부를 수 있다 */
export const useRestoreDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      api.patch<DocumentDetail>(`/documents/${id}/restore`),
    onSuccess: (document) => {
      invalidatePlayer(queryClient);
      queryClient.setQueryData(documentKeys.detail(document.id), document);
      queryClient.invalidateQueries({
        queryKey: ['projects', document.projectId],
      });
      return queryClient.invalidateQueries({ queryKey: documentKeys.lists });
    },
  });
};
