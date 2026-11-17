import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { FilterOptionRow } from '@/features/ticket/components/filter/fields/FilterOptionRow.tsx';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator.tsx';
import { ChevronDown } from 'lucide-react';

interface FilterOption<T> {
  value: T;
  label: string; // 기본 표시
}

interface MultiSelectFilterProps<T extends string | number> {
  label: string; // 트리거 문구: '상태', '우선순위', '라벨'
  options: FilterOption<T>[];
  selected: T[];
  onChange: (next: T[]) => void;
  renderOption?: (option: FilterOption<T>) => ReactNode; // 행 내용을 변경하고 싶을때
  getCount?: (value: T) => number; // 옵션 옆 수량, 없으면 표기x
  header?: ReactNode; // 목록 위 슬롯 (라벨 검색창, AND/OR 토글용)
  onOpenChange?: (open: boolean) => void;
}

export const MultiSelectFilter = <T extends string | number>({
  label,
  options,
  selected,
  onChange,
  renderOption,
  getCount,
  header,
  onOpenChange,
}: MultiSelectFilterProps<T>) => {
  const toggle = (value: T) => {
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value) // 이미 있으면 빼기
        : [...selected, value], // 없으면 더하기
    );
  };

  return (
    <Popover onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <Button>
            {label}
            {selected.length !== 0 && (
              <Badge className="bg-muted-foreground rounded-full">
                {selected.length}
              </Badge>
            )}
            <ChevronDown />
          </Button>
        }
      />
      <PopoverContent>
        {header}
        {options.map((option) => (
          <FilterOptionRow
            key={String(option.value)}
            checked={selected.includes(option.value)}
            onToggle={() => toggle(option.value)}
            count={getCount?.(option.value)}
          >
            {renderOption ? renderOption(option) : option.label}
          </FilterOptionRow>
        ))}
        <Separator />
        <div className="flex flex-1 justify-between">
          <span>{selected.length}개 선택</span>
          <button
            type="button"
            onClick={() => onChange([])}
            className="underline"
          >
            선택 해제
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
};
