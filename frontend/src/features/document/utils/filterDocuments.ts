import type { DocumentListItem } from '@/features/document/types.ts';
import type { Label } from '@/features/label/types.ts';
import { matchesKoreanSearch } from '@/lib/searchUtils.ts';

export const filterDocuments = (
  documents: DocumentListItem[],
  query: string,
  labelId: number | null,
) =>
  documents.filter(
    (document) =>
      matchesKoreanSearch(document.title, query) &&
      (labelId === null || document.labels.some((l) => l.id === labelId)),
  );

/** 목록의 문서에 붙어 있는 라벨만 필터로 보여준다 */
export const collectLabels = (documents: DocumentListItem[]): Label[] => {
  const labels = new Map(
    documents.flatMap((d) => d.labels).map((label) => [label.id, label]),
  );
  return [...labels.values()].sort((a, b) => a.name.localeCompare(b.name));
};
