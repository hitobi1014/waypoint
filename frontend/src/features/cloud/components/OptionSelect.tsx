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
}: OptionSelectProps<T>) => {
  const selected = options.find((option) => option.value === value);
  return (
    <Select
      value={value ?? null}
      onValueChange={(next) => next !== null && onValueChange(next as T)}
      disabled={disabled}
    >
      <SelectTrigger id={id} aria-label={ariaLabel} className="w-full min-w-0">
        <SelectValue className="min-w-0" placeholder={placeholder}>
          {selected && <span className="truncate">{selected.label}</span>}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="start"
        className="w-auto max-w-[calc(100vw-2rem)] min-w-(--anchor-width)"
      >
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="*:first:min-w-0 *:first:shrink *:first:whitespace-normal"
            >
              <span className="min-w-0 wrap-anywhere">{option.label}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
