import { z } from 'zod';
import { documentSchema } from '@/features/document/schemas/documentSchema.ts';

// 임시 저장은 이 브라우저에만 남는다. 문서 입력값만 넣고 인증 정보는 넣지 않는다
const draftSchema = z.object({
  // 길이를 넘긴 상태로 쓰던 글도 되살려야 하므로 저장 검증 규칙은 쓰지 않는다
  values: z.object({
    title: z.string(),
    content: z.string(),
    milestoneId: documentSchema.shape.milestoneId,
    labelIds: documentSchema.shape.labelIds,
  }),
  /** 작성을 시작한 서버 버전 (새 문서는 null) */
  version: z.number().nullable(),
  savedAt: z.string(),
});

export type DocumentDraft = z.infer<typeof draftSchema>;

export const draftKey = (
  userId: number | string,
  projectId: number,
  documentId: number | 'new',
) => `waypoint:document-draft:${userId}:${projectId}:${documentId}`;

export const readDraft = (key: string): DocumentDraft | null => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return draftSchema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null;
  }
};

/** 저장 공간이 없거나 막혀 있으면 false */
export const writeDraft = (key: string, draft: DocumentDraft): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
};

export const removeDraft = (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // 저장소가 막혀 있으면 지울 것도 없다
  }
};
