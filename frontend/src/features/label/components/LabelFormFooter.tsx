import { Command, CornerDownLeft } from 'lucide-react';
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
  'bg-primary-foreground/20 inline-flex h-5 min-w-5 items-center justify-center rounded px-1 text-[11px] font-medium';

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
        <span className="ml-1 flex items-center gap-1">
          <kbd className={KEYCAP_CLASS}>
            {isMac ? <Command className="size-3" /> : 'Ctrl'}
          </kbd>
          <kbd className={KEYCAP_CLASS}>
            <CornerDownLeft className="size-3" />
          </kbd>
        </span>
      </Button>
    </DialogFooter>
  );
};
