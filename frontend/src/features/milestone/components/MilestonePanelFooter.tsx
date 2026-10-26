import { Button } from '@/components/ui/button';
import { SheetFooter } from '@/components/ui/sheet';
import { MILESTONE_STATUS_CONFIG } from '@/features/milestone/constants/milestoneStatus.ts';
import { cn } from '@/lib/utils.ts';
import type { FormMode } from '@/types/form.ts';

interface MilestonePanelFooterProps {
  mode: FormMode;
  isSubmitting: boolean;
  onCancel: () => void;
}

export const MilestonePanelFooter = ({
  mode,
  isSubmitting,
  onCancel,
}: MilestonePanelFooterProps) => {
  return (
    <SheetFooter className="border-t p-4">
      <div className="flex w-full items-center gap-2">
        {mode === 'create' && (
          <div className="text-muted-foreground flex items-center gap-x-2 text-xs">
            <div
              className={cn(
                'h-2 w-2 rounded-full',
                MILESTONE_STATUS_CONFIG.PLANNED.badgeColor,
              )}
            />
            예정 상태로 생성됩니다
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            취소
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {mode === 'create' ? '생성' : '수정'}
          </Button>
        </div>
      </div>
    </SheetFooter>
  );
};
