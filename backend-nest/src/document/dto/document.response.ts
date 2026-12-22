import type { DocumentRow } from '../../db/schema/index.js';
import type { LabelResponse } from '../../label/dto/label.response.js';
import type { DocumentSummary } from '../document.repository.js';

export interface DocumentListResponse {
  id: number;
  projectId: number;
  /** 마일스톤이 삭제되었으면 milestoneTitle 과 함께 null */
  milestoneId: number | null;
  milestoneTitle: string | null;
  title: string;
  labels: LabelResponse[];
  pinnedAt: Date | null;
  updatedAt: Date;
}

export interface DocumentResponse extends DocumentListResponse {
  content: string;
  createdAt: Date;
  version: number;
}

/** 제목이 없는(삭제된) 마일스톤은 ID 도 내보내지 않는다 */
const visibleMilestoneId = (milestoneId: number | null, milestoneTitle: string | null) =>
  milestoneTitle === null ? null : milestoneId;

export const toDocumentListResponse = (
  document: DocumentSummary,
  milestoneTitle: string | null,
  labels: LabelResponse[],
): DocumentListResponse => ({
  id: document.id,
  projectId: document.projectId,
  milestoneId: visibleMilestoneId(document.milestoneId, milestoneTitle),
  milestoneTitle,
  title: document.title,
  labels,
  pinnedAt: document.pinnedAt,
  updatedAt: document.updatedAt,
});

export const toDocumentResponse = (
  document: DocumentRow,
  milestoneTitle: string | null,
  labels: LabelResponse[],
): DocumentResponse => ({
  ...toDocumentListResponse(document, milestoneTitle, labels),
  content: document.content,
  createdAt: document.createdAt,
  version: document.version,
});
