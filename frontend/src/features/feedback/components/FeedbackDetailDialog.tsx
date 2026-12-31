import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { FeedbackDetail } from '@/features/feedback/components/FeedbackDetail.tsx';
import type { Feedback } from '@/features/feedback/types.ts';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';

interface FeedbackDetailDialogProps {
  /** null 이면 닫힘 */
  feedback: Feedback | null;
  onChange: (feedback: Feedback) => void;
  onClose: () => void;
}

/** PC 는 다이얼로그, 모바일은 바텀 시트 */
export const FeedbackDetailDialog = ({
  feedback,
  onChange,
  onClose,
}: FeedbackDetailDialogProps) => {
  const isMobile = useIsMobile();
  const title = feedback && `의견 #${feedback.id}`;
  const onOpenChange = (open: boolean) => !open && onClose();

  const detail = feedback && (
    <FeedbackDetail
      key={feedback.id}
      feedback={feedback}
      onChange={onChange}
      onDeleted={onClose}
    />
  );

  if (isMobile) {
    return (
      <Sheet open={!!feedback} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {detail}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={!!feedback} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {detail}
      </DialogContent>
    </Dialog>
  );
};
