import { CommandItem } from '@/components/ui/command';
import { CheckboxIndicator } from '@/components/common/CheckboxIndicator.tsx';
import type { Label } from '@/features/label/types';

interface LabelOptionProps {
  label: Label;
  checked: boolean;
  onToggle: () => void;
}

// cmdk 항목: 방향키 이동/Enter 선택은 Command가 처리한다. 체크 표시는 CommandItem 내장 아이콘(data-checked)을 쓴다
export const LabelOption = ({ label, checked, onToggle }: LabelOptionProps) => (
  <CommandItem
    value={`label-${label.id}`}
    indicator={
      <CheckboxIndicator checked={checked} className="mt-0.5 self-start" />
    }
    onSelect={onToggle}
    className="items-start"
  >
    <span
      className="mt-1 size-3 shrink-0 rounded-full"
      style={{ backgroundColor: label.color }}
    />
    <div className="min-w-0 flex-1">
      <p className="truncate font-medium">{label.name}</p>
      {label.description && (
        <p className="text-muted-foreground mt-0.5 truncate text-xs">
          {label.description}
        </p>
      )}
    </div>
  </CommandItem>
);
