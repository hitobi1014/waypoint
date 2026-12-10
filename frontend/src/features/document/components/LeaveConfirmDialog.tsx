import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface LeaveConfirmDialogProps {
  open: boolean;
  /** 임시 저장에 실패했으면 나가면 사라진다 */
  draftFailed: boolean;
  onStay: () => void;
  onLeave: () => void;
}

export const LeaveConfirmDialog = ({
  open,
  draftFailed,
  onStay,
  onLeave,
}: LeaveConfirmDialogProps) => (
  <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onStay()}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>저장하지 않고 나갈까요?</AlertDialogTitle>
        <AlertDialogDescription>
          {draftFailed
            ? '임시 저장을 하지 못해, 나가면 작성 중인 내용이 사라집니다.'
            : '작성 중인 내용은 임시 저장되어 있어, 다시 들어오면 이어서 쓸 수 있어요.'}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>계속 쓰기</AlertDialogCancel>
        <AlertDialogAction onClick={onLeave}>나가기</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
