import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { FilterOptionRow } from '@/features/ticket/components/filter/fields/FilterOptionRow.tsx';
import { useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandList,
} from '@/components/ui/command.tsx';

interface FilterOption<T> {
  value: T;
  label: string; // 기본 표시
}

// 목록 위 검색창. 필터링은 호출부가 options를 줄여서 넘기는 방식(cmdk 자체 필터는 끔)
interface FilterSearch {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

interface MultiSelectFilterProps<T extends string | number> {
  label: string; // 트리거 문구: '상태', '우선순위', '라벨'
  options: FilterOption<T>[];
  selected: T[];
  onChange: (next: T[]) => void;
  renderOption?: (option: FilterOption<T>) => ReactNode; // 행 내용을 변경하고 싶을때
  getCount?: (value: T) => number; // 옵션 옆 수량, 없으면 표기x
  search?: FilterSearch; // 있으면 목록 위에 검색창 표시 (라벨 필터)
  onOpenChange?: (open: boolean) => void;
}

export const MultiSelectFilter = <T extends string | number>({
  label,
  options,
  selected,
  onChange,
  renderOption,
  getCount,
  search,
  onOpenChange,
}: MultiSelectFilterProps<T>) => {
  const commandRef = useRef<HTMLDivElement>(null);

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
          <Button variant="outline">
            {label}
            {selected.length !== 0 && <Badge>{selected.length}</Badge>}
            <PixelIcon name="chevron-down" className="size-4" />
          </Button>
        }
      />
      {/* 검색창이 없으면 열릴 때 Command 루트에 포커스: 기본값(첫 번째 탭 가능 요소)이면 "선택 해제" 버튼에 포커스가 가서
          방향키/Enter가 목록으로 전달되지 않고 버튼에 포커스 링이 보인다 */}
      <PopoverContent initialFocus={search ? true : commandRef}>
        <Command
          ref={commandRef}
          shouldFilter={false}
          className="gap-y-2 outline-hidden"
        >
          {search && (
            <CommandInput
              autoFocus
              placeholder={search.placeholder}
              value={search.value}
              onValueChange={search.onChange}
            />
          )}
          <CommandList>
            {/* options가 비면(검색 결과 없음) 표시. options.map과 같은 레벨의 형제로 둔다 */}
            <CommandEmpty>
              {search?.value.trim()
                ? '검색 결과가 없습니다'
                : '항목이 없습니다'}
            </CommandEmpty>
            {options.map((option) => (
              <FilterOptionRow
                key={String(option.value)}
                value={option.value}
                checked={selected.includes(option.value)}
                onToggle={toggle}
                count={getCount?.(option.value)}
              >
                {renderOption ? renderOption(option) : option.label}
              </FilterOptionRow>
            ))}
          </CommandList>
          <div className="border-px-line flex justify-between border-t-2">
            <span>{selected.length}개 선택</span>
            <button
              type="button"
              onClick={() => onChange([])}
              className="underline max-md:min-h-11 max-md:px-2"
            >
              선택 해제
            </button>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
