import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface OptionSelectProps<T extends string | number> {
  id: string;
  'aria-label'?: string;
  options: { value: T; label: string }[];
  value: T | undefined;
  onValueChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
}

export const OptionSelect = <T extends string | number>({
  id,
  options,
  value,
  onValueChange,
  placeholder,
  disabled,
  'aria-label': ariaLabel,
}: OptionSelectProps<T>) => (
  <Select
    value={value ?? null}
    onValueChange={(next) => next !== null && onValueChange(next as T)}
    disabled={disabled}
  >
    <SelectTrigger id={id} aria-label={ariaLabel} className="w-full min-w-0">
      <SelectValue placeholder={placeholder}>
        {options.find((option) => option.value === value)?.label}
      </SelectValue>
    </SelectTrigger>
    <SelectContent alignItemWithTrigger={false}>
      <SelectGroup>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectGroup>
    </SelectContent>
  </Select>
);
