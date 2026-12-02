import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { Milestone } from '@/features/milestone/types.ts';

interface DoneConfirmDialogProps {
  milestone: Milestone | null;
  onConfirm: () => void;
  onClose: () => void;
}

// 미완료 티켓이 남은 마일스톤을 DONE으로 바꿀 때의 경고 (확인하면 그대로 변경)
export const DoneConfirmDialog = ({
  milestone,
  onConfirm,
  onClose,
}: DoneConfirmDialogProps) => {
  const remaining = milestone
    ? milestone.ticketCount - milestone.completedTicketCount
    : 0;

  return (
    <AlertDialog open={!!milestone} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <PixelIcon name="alert" className="text-tone-amber-solid" />
          </AlertDialogMedia>
          <AlertDialogTitle>미완료 티켓이 남아 있습니다</AlertDialogTitle>
          <AlertDialogDescription>
            <strong>"{milestone?.title}"</strong>에 완료되지 않은 티켓이{' '}
            <strong>{remaining}개</strong> 있습니다.
            <br />
            그래도 완료(Done) 상태로 변경하시겠습니까?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>취소</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>완료로 변경</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
