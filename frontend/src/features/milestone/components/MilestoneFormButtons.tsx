import { SubmitShortcutHint } from '@/components/SubmitShortcutHint.tsx';
import { Button } from '@/components/ui/button';
import { MILESTONE_STATUS_CONFIG } from '@/features/milestone/constants/milestoneStatus.ts';
import { SUBMIT_KEYS } from '@/lib/platform.ts';
import { cn } from '@/lib/utils.ts';
import type { FormMode } from '@/types/form.ts';

interface MilestoneFormButtonsProps {
  mode: FormMode;
  isSubmitting: boolean;
  onCancel: () => void;
  // 모바일 하단 바: 버튼을 가로로 채우고(취소 1 : 확인 2) 안내 문구는 숨긴다
  stretch?: boolean;
}

export const MilestoneFormButtons = ({
  mode,
  isSubmitting,
  onCancel,
  stretch = false,
}: MilestoneFormButtonsProps) => {
  return (
    <div className="flex w-full items-center gap-4">
      {mode === 'create' && !stretch && (
        <div className="text-muted-foreground flex items-center gap-x-2">
          <div
            className={cn(
              'h-2 w-2',
              MILESTONE_STATUS_CONFIG.PLANNED.badgeColor,
            )}
          />
          예정 상태로 생성됩니다
        </div>
      )}
      <div
        className={cn(
          'flex items-center gap-4',
          stretch ? 'flex-1' : 'ml-auto',
        )}
      >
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
          aria-keyshortcuts={SUBMIT_KEYS}
        >
          {mode === 'create' ? '생성' : '수정'}
          <SubmitShortcutHint />
        </Button>
      </div>
    </div>
  );
};
