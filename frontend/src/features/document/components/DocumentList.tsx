import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { Button } from '@/components/ui/button';
import { DocumentFilters } from '@/features/document/components/DocumentFilters.tsx';
import { DocumentRow } from '@/features/document/components/DocumentRow.tsx';
import type { DocumentListItem } from '@/features/document/types.ts';
import {
  collectLabels,
  filterDocuments,
} from '@/features/document/utils/filterDocuments.ts';

interface DocumentListProps {
  documents: DocumentListItem[];
  selectedId?: number;
  onCreate: () => void;
  query: string;
  onQueryChange: (query: string) => void;
  labelId: number | null;
  onLabelChange: (labelId: number | null) => void;
}

export const DocumentList = ({
  documents,
  selectedId,
  onCreate,
  query,
  onQueryChange,
  labelId,
  onLabelChange,
}: DocumentListProps) => {
  const labels = collectLabels(documents);
  // 고른 라벨이 목록에서 사라지면 전체로 본다
  const activeLabelId = labels.some((l) => l.id === labelId) ? labelId : null;
  const filtered = filterDocuments(documents, query, activeLabelId);

  return (
    <PixelPanel
      title={`문서 ${documents.length}`}
      actions={
        <Button size="sm" onClick={onCreate}>
          새 문서
        </Button>
      }
      bodyClassName="p-0"
    >
      <div className="border-px-line border-b-2 p-3">
        <DocumentFilters
          query={query}
          onQueryChange={onQueryChange}
          labels={labels}
          labelId={activeLabelId}
          onLabelChange={onLabelChange}
        />
      </div>
      {filtered.length === 0 ? (
        <PixelState
          className="p-4"
          state="empty"
          title="조건에 맞는 문서가 없습니다."
        />
      ) : (
        filtered.map((document) => (
          <DocumentRow
            key={document.id}
            document={document}
            selected={document.id === selectedId}
          />
        ))
      )}
    </PixelPanel>
  );
};
