import { Checkbox } from '@/components/ui/checkbox';
import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';

interface FilterOptionRowProps {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
  count?: number;
}

export const FilterOptionRow = ({
  checked,
  onToggle,
  children,
  count,
}: FilterOptionRowProps) => {
  return (
    <Label className="flex cursor-pointer items-center gap-2 p-1">
      <Checkbox checked={checked} onCheckedChange={onToggle} />
      <div className="flex flex-1 items-center justify-between">
        <div className="flex items-center gap-x-2">{children}</div>
        {count !== undefined && <span>{count}</span>}
      </div>
    </Label>
  );
};
