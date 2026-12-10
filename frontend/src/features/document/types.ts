import type { Label } from '@/features/label/types.ts';

export interface DocumentListItem {
  id: number;
  projectId: number;
  milestoneId: number | null;
  milestoneTitle: string | null;
  title: string;
  labels: Label[]; // 이름순
  pinnedAt: string | null; // ISO-8601 UTC
  updatedAt: string;
}

export interface DocumentDetail extends DocumentListItem {
  content: string;
  createdAt: string;
  version: number;
}

export interface CreateDocumentRequest {
  projectId: number;
  title: string;
  content: string;
  milestoneId: number | null;
  labelIds: number[];
}

// PATCH 는 전체 교체. version 은 마지막으로 받은 값
export type UpdateDocumentRequest = Omit<CreateDocumentRequest, 'projectId'> & {
  version: number;
};
