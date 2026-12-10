import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  TECH_CATEGORIES,
  TECH_CATEGORY_LABEL,
  type TechCategory,
} from '@/features/techStack/constants/techCategory.ts';

interface TechCategorySelectProps {
  id: string;
  value: TechCategory | undefined;
  onValueChange: (value: TechCategory) => void;
}

export const TechCategorySelect = ({
  id,
  value,
  onValueChange,
}: TechCategorySelectProps) => (
  <Select
    value={value ?? null}
    onValueChange={(v) => v && onValueChange(v as TechCategory)}
  >
    <SelectTrigger id={id} className="w-full">
      <SelectValue placeholder="분류를 선택하세요">
        {value && TECH_CATEGORY_LABEL[value]}
      </SelectValue>
    </SelectTrigger>
    <SelectContent>
      <SelectGroup>
        {TECH_CATEGORIES.map((category) => (
          <SelectItem key={category} value={category}>
            {TECH_CATEGORY_LABEL[category]}
          </SelectItem>
        ))}
      </SelectGroup>
    </SelectContent>
  </Select>
);
