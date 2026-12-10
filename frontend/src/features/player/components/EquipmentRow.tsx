import { ChoiceChip } from '@/components/pixel/ChoiceChip.tsx';
import type { EquipmentOption } from '@/features/player/utils/equipmentOptions.ts';

interface EquipmentRowProps {
  label: string;
  emptyLabel: string;
  options: EquipmentOption[];
  value: string | null;
  disabled: boolean;
  onSelect: (value: string | null) => void;
}

export const EquipmentRow = ({
  label,
  emptyLabel,
  options,
  value,
  disabled,
  onSelect,
}: EquipmentRowProps) => (
  <div
    role="group"
    aria-label={label}
    className="flex flex-col gap-2 md:flex-row md:items-start md:gap-3"
  >
    <span className="text-muted-foreground shrink-0 md:w-12 md:pt-2">
      {label}
    </span>
    <div className="flex flex-wrap gap-2">
      <ChoiceChip
        selected={value === null}
        disabled={disabled}
        onClick={() => onSelect(null)}
      >
        {emptyLabel}
      </ChoiceChip>
      {options.map((option) => (
        <ChoiceChip
          key={option.value}
          selected={value === option.value}
          disabled={disabled || option.locked}
          title={option.locked ? option.hint : undefined}
          aria-label={
            option.locked ? `${option.name} (${option.hint})` : undefined
          }
          onClick={() => onSelect(option.value)}
        >
          {option.name}
        </ChoiceChip>
      ))}
    </div>
  </div>
);
