import type { ReactNode } from 'react';
import { CommandItem } from '@/components/ui/command.tsx';
import { CheckboxIndicator } from '@/components/common/CheckboxIndicator.tsx';

interface FilterOptionRowProps<T extends string | number> {
  value: T; // 옵션 값 (상태/우선순위 문자열, 라벨 id 숫자)
  checked: boolean;
  onToggle: (value: T) => void;
  children: ReactNode;
  count?: number;
}

export const FilterOptionRow = <T extends string | number>({
  value,
  checked,
  onToggle,
  children,
  count,
}: FilterOptionRowProps<T>) => {
  return (
    <CommandItem
      // cmdk의 항목 식별자라 문자열이어야 한다. 이 값은 cmdk 자체 필터의 비교 대상이기도 한데,
      // 필터링은 호출부가 하므로 MultiSelectFilter에서 shouldFilter={false}로 꺼 둔 상태에 기대고 있다
      value={String(value)}
      indicator={<CheckboxIndicator checked={checked} />}
      onSelect={() => onToggle(value)}
      className="items-start"
    >
      <div className="flex w-full items-center justify-between px-2">
        <div className="flex items-center gap-x-2">{children}</div>
        {count && <span>{count}</span>}
      </div>
    </CommandItem>
  );
};
