import { useRef } from 'react';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Input } from '@/components/ui/input';
import { usePageShortcuts } from '@/hooks/usePageShortcuts.ts';

interface TicketSearchInputProps {
  value: string;
  onChange: (value: string) => void;
}

export const TicketSearchInput = ({
  value,
  onChange,
}: TicketSearchInputProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const focusInput = () => inputRef.current?.focus();
  usePageShortcuts([
    { code: 'KeyF', keyText: 'F', label: '티켓 검색', action: focusInput },
    { code: 'Slash', keyText: '/', label: '티켓 검색', action: focusInput },
  ]);

  const clear = () => {
    onChange('');
    focusInput();
  };

  return (
    <div className="relative min-w-0 flex-1 md:w-64 md:flex-none">
      <PixelIcon
        name="search"
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2"
      />
      <Input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="제목 또는 번호 (WAY-12)"
        aria-label="티켓 검색"
        className="pr-10 pl-8"
      />
      {value && (
        <button
          type="button"
          aria-label="검색어 지우기"
          onClick={clear}
          className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex w-10 items-center justify-center"
        >
          <PixelIcon name="close" className="size-4" />
        </button>
      )}
    </div>
  );
};
