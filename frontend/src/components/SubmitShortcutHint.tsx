import { Command } from 'lucide-react';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { isMac } from '@/lib/platform.ts';

const KEYCAP_CLASS =
  'bg-primary-foreground/20 inline-flex h-6 min-w-6 items-center justify-center px-1';

/** 저장 버튼 안의 Cmd/Ctrl + Enter 표기. 키보드가 없는 모바일 폭에서는 숨긴다 */
export const SubmitShortcutHint = () => (
  <span
    aria-hidden="true"
    className="ml-1 flex items-center gap-1 max-md:hidden"
  >
    <kbd className={KEYCAP_CLASS}>
      {isMac ? <Command className="size-3" /> : 'Ctrl'}
    </kbd>
    <kbd className={KEYCAP_CLASS}>
      <PixelIcon name="enter" className="size-4" />
    </kbd>
  </span>
);
