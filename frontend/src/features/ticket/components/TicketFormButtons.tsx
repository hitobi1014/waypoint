import { Button } from '@/components/ui/button';
import { SubmitShortcutHint } from '@/components/SubmitShortcutHint.tsx';
import { isMac } from '@/lib/platform.ts';
import { cn } from '@/lib/utils.ts';

interface TicketFormButtonsProps {
  submitLabel: string;
  isSubmitting: boolean;
  onCancel: () => void;
  // 모바일 하단 바: 버튼을 가로로 채운다 (취소 1 : 확인 2)
  stretch?: boolean;
}

export const TicketFormButtons = ({
  submitLabel,
  isSubmitting,
  onCancel,
  stretch = false,
}: TicketFormButtonsProps) => (
  <div className={cn('flex gap-2', stretch && 'gap-4')}>
    <Button
      type="button"
      variant="outline"
      className={cn(stretch && 'flex-1')}
      onClick={onCancel}
    >
      취소
    </Button>
    <Button
      type="submit"
      className={cn(stretch && 'flex-[2]')}
      disabled={isSubmitting}
      aria-keyshortcuts={isMac ? 'Meta+Enter' : 'Control+Enter'}
    >
      {submitLabel}
      <SubmitShortcutHint />
    </Button>
  </div>
);
