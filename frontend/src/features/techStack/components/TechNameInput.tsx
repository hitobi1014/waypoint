import type { Ref } from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { Input } from '@/components/ui/input';
import { useTechStackSuggestions } from '@/features/techStack/api/useTechStacks.ts';
import { TECH_CATEGORY_LABEL } from '@/features/techStack/constants/techCategory.ts';
import { useDebouncedValue } from '@/features/techStack/hooks/useDebouncedValue.ts';
import type { TechStackSuggestion } from '@/features/techStack/types.ts';

interface TechNameInputProps {
  id: string;
  projectId: number;
  value: string;
  onChange: (value: string) => void;
  onPick: (suggestion: TechStackSuggestion) => void;
  inputRef?: Ref<HTMLInputElement>;
  'aria-invalid'?: boolean;
}

/** 다른 프로젝트에 쓴 이름을 제안하는 입력칸. 목록에 없는 이름도 그대로 쓸 수 있다 */
export const TechNameInput = ({
  id,
  projectId,
  value,
  onChange,
  onPick,
  inputRef,
  'aria-invalid': ariaInvalid,
}: TechNameInputProps) => {
  const query = useDebouncedValue(value.trim());
  const { data = [] } = useTechStackSuggestions(projectId, query);
  // 입력이 비면 지난 검색 결과를 보여주지 않는다
  const suggestions = value.trim() ? data : [];

  return (
    // mode="none": 서버가 이미 걸러 주므로 브라우저에서 다시 거르지 않는다
    <Autocomplete.Root
      items={suggestions}
      mode="none"
      value={value}
      onValueChange={onChange}
      itemToStringValue={(item: TechStackSuggestion) => item.name}
    >
      <Autocomplete.Input
        id={id}
        ref={inputRef}
        autoComplete="off"
        aria-invalid={ariaInvalid}
        render={<Input />}
      />
      {suggestions.length > 0 && (
        <Autocomplete.Portal>
          <Autocomplete.Positioner sideOffset={4} className="z-50">
            <Autocomplete.Popup className="bg-popover text-popover-foreground pixel-border pixel-border-strong max-h-60 w-(--anchor-width) overflow-y-auto">
              <Autocomplete.List>
                {(item: TechStackSuggestion) => (
                  <Autocomplete.Item
                    key={item.name}
                    value={item}
                    onClick={() => onPick(item)}
                    className="data-highlighted:bg-px-inset flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3"
                  >
                    <span className="truncate">{item.name}</span>
                    <span className="text-muted-foreground shrink-0">
                      {TECH_CATEGORY_LABEL[item.category]}
                    </span>
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      )}
    </Autocomplete.Root>
  );
};
