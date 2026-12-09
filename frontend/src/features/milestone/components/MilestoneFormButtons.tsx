import { Button } from '@/components/ui/button';
import { MILESTONE_STATUS_CONFIG } from '@/features/milestone/constants/milestoneStatus.ts';
import { cn } from '@/lib/utils.ts';
import type { FormMode } from '@/types/form.ts';

interface MilestonePanelFooterProps {
  mode: FormMode;
  isSubmitting: boolean;
  onCancel: () => void;
}

export const MilestoneFormButtons = ({
  mode,
  isSubmitting,
  onCancel,
}: MilestonePanelFooterProps) => {
  return (
    <div className="flex w-full items-center gap-4">
      {mode === 'create' && (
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
      <div className="ml-auto flex items-center gap-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          취소
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {mode === 'create' ? '생성' : '수정'}
        </Button>
      </div>
    </div>
  );
};
