import { useLabels } from '@/features/label/api/useLabels.ts';
import { useState } from 'react';
import { MultiSelectFilter } from '@/features/ticket/components/filter/MultiSelectFilter.tsx';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input.tsx';
import { matchesKoreanSearch } from '@/features/ticket/utils/searchUtils.ts';

interface LabelFilterProps {
  selected: number[];
  onChange: (next: number[]) => void;
  getCount?: (labelId: number) => number;
}

export const LabelFilter = ({
  selected,
  onChange,
  getCount,
}: LabelFilterProps) => {
  const { data: labels = [] } = useLabels();
  const [searchValue, setSearchValue] = useState<string>('');
  // value: T;
  // label: string; // 기본 표시
  const options = labels
    .filter((label) => matchesKoreanSearch(label.name, searchValue))
    .map((label) => ({
      value: label.id,
      label: label.name,
    }));

  return (
    <MultiSelectFilter
      label={'라벨'}
      options={options}
      selected={selected}
      onChange={onChange}
      getCount={getCount}
      onOpenChange={() => setSearchValue('')}
      header={
        <div className="p-3 pb-2">
          <div className="relative">
            <Search className="text-muted-foreground absolute top-2.5 left-2 h-4 w-4" />
            <Input
              placeholder="라벨 검색"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="pl-8"
              aria-label="라벨 검색"
            />
          </div>
        </div>
      }
      renderOption={(option) => {
        const color = labels.find((l) => l.id === option.value)?.color;
        return (
          <div className="flex items-center gap-2">
            <div
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span className="text-sm font-medium">{option.label}</span>
          </div>
        );
      }}
    />
  );
};
