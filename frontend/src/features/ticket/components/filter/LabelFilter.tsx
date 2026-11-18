import { useLabels } from '@/features/label/api/useLabels.ts';
import { useState } from 'react';
import { MultiSelectFilter } from '@/features/ticket/components/filter/MultiSelectFilter.tsx';
import { matchesKoreanSearch } from '@/lib/searchUtils.ts';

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
      search={{
        value: searchValue,
        onChange: setSearchValue,
        placeholder: '라벨 검색',
      }}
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
