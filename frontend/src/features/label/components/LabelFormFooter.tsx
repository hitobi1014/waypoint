import { SubmitShortcutHint } from '@/components/SubmitShortcutHint.tsx';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import type { FormMode } from '@/types/form.ts';

interface LabelFormFooterProps {
  mode: FormMode;
  isSubmitting: boolean;
  onCancel: () => void;
}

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
        <SubmitShortcutHint />
      </Button>
    </DialogFooter>
  );
};
