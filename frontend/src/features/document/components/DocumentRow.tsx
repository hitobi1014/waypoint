import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import type { DocumentListItem } from '@/features/document/types.ts';
import { LabelBadge } from '@/features/label/components/LabelBadge.tsx';
import { cn } from '@/lib/utils.ts';
import { formatDisplayDate } from '@/utils/dateUtils.ts';

interface DocumentRowProps {
  document: DocumentListItem;
  selected?: boolean;
}

export const DocumentRow = ({ document, selected }: DocumentRowProps) => (
  <Link
    to={`/projects/${document.projectId}/documents/${document.id}`}
    aria-current={selected ? 'page' : undefined}
    className={cn(
      'border-px-line hover:bg-px-inset flex min-h-16 flex-col justify-center gap-1 border-b-2 border-dashed px-4 py-2 last:border-b-0',
      selected && 'bg-px-inset text-primary',
    )}
  >
    <span className="flex min-w-0 items-center gap-2">
      {document.pinnedAt && (
        <PixelIcon
          name="bookmark"
          className="text-primary size-4 shrink-0"
          label="고정됨"
        />
      )}
      <span className="truncate">{document.title}</span>
    </span>
    <span className="flex items-center justify-between gap-2">
      <span className="flex min-w-0 flex-wrap gap-1">
        {document.labels.map((label) => (
          <LabelBadge key={label.id} name={label.name} color={label.color} />
        ))}
      </span>
      <span className="text-muted-foreground shrink-0">
        {formatDisplayDate(document.updatedAt, 'MM-dd')}
      </span>
    </span>
  </Link>
);
