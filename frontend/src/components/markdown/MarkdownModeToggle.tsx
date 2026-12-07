import { Columns2, Eye, Pencil, type LucideIcon } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export type MarkdownMode = 'edit' | 'split' | 'preview';

const MODES: { value: MarkdownMode; label: string; Icon: LucideIcon }[] = [
  { value: 'edit', label: '편집', Icon: Pencil },
  { value: 'split', label: '편집과 미리보기', Icon: Columns2 },
  { value: 'preview', label: '미리보기', Icon: Eye },
];

interface MarkdownModeToggleProps {
  value: MarkdownMode;
  onChange: (mode: MarkdownMode) => void;
}

/** 편집 / 분할 / 미리보기 중 하나를 고르는 아이콘 토글 */
export function MarkdownModeToggle({
  value,
  onChange,
}: MarkdownModeToggleProps) {
  return (
    <ToggleGroup
      value={[value]}
      // 이미 선택된 버튼을 다시 누르면 빈 배열이 오므로 무시한다 (항상 하나는 선택)
      onValueChange={(values) => {
        if (values[0]) onChange(values[0] as MarkdownMode);
      }}
      spacing={1}
      aria-label="보기 방식"
    >
      {MODES.map(({ value: mode, label, Icon }) => (
        <ToggleGroupItem
          key={mode}
          value={mode}
          aria-label={label}
          title={label}
          className="pixel-border bg-px-inset text-muted-foreground aria-pressed:bg-px-inset aria-pressed:text-primary aria-pressed:hover:bg-px-inset h-8 w-8 px-0 [--pxb-color:var(--px-line-strong)] aria-pressed:[--pxb-color:var(--px-mint)]"
        >
          <Icon className="size-4" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
