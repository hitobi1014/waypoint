import { useRef } from 'react';
import { Input } from '@/components/ui/input';
import { usePageShortcuts } from '@/hooks/usePageShortcuts.ts';
import type { Label } from '@/features/label/types.ts';
import { cn } from '@/lib/utils.ts';

interface DocumentFiltersProps {
  query: string;
  onQueryChange: (query: string) => void;
  labels: Label[];
  labelId: number | null;
  onLabelChange: (labelId: number | null) => void;
}

export const DocumentFilters = ({
  query,
  onQueryChange,
  labels,
  labelId,
  onLabelChange,
}: DocumentFiltersProps) => {
  const searchRef = useRef<HTMLInputElement>(null);
  usePageShortcuts([
    {
      code: 'Slash',
      keyText: '/',
      label: '문서 제목 검색',
      action: () => searchRef.current?.focus(),
    },
  ]);

  const chip = (id: number | null, name: string) => (
    <button
      key={id ?? 'all'}
      type="button"
      aria-pressed={labelId === id}
      onClick={() => onLabelChange(id)}
      className={cn(
        'pixel-border min-h-9 px-2',
        labelId === id
          ? 'bg-px-inset text-primary pixel-border-mint'
          : 'text-muted-foreground',
      )}
    >
      {name}
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      <Input
        ref={searchRef}
        aria-label="문서 제목 검색"
        placeholder="제목 검색"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
      />
      {labels.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {chip(null, '전체')}
          {labels.map((label) => chip(label.id, label.name))}
        </div>
      )}
    </div>
  );
};
