import { Command } from 'lucide-react';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { isMac } from '@/lib/platform.ts';
import type { FormMode } from '@/types/form.ts';

interface LabelFormFooterProps {
  mode: FormMode;
  isSubmitting: boolean;
  onCancel: () => void;
}

const KEYCAP_CLASS =
  'bg-primary-foreground/20 inline-flex h-6 min-w-6 items-center justify-center px-1';

export const LabelFormFooter = ({
  mode,
  isSubmitting,
  onCancel,
}: LabelFormFooterProps) => {
  return (
    <DialogFooter className="items-center sm:justify-between">
      <Button type="button" variant="ghost" onClick={onCancel}>
        취소
      </Button>
      <Button type="submit" disabled={isSubmitting}>
        {mode === 'create' ? '생성' : '저장'}
        <span className="ml-1 flex items-center gap-1 max-md:hidden">
          <kbd className={KEYCAP_CLASS}>
            {isMac ? <Command className="size-3" /> : 'Ctrl'}
          </kbd>
          <kbd className={KEYCAP_CLASS}>
            <PixelIcon name="enter" className="size-4" />
          </kbd>
        </span>
      </Button>
    </DialogFooter>
  );
};
