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

interface ConflictDialogProps {
  open: boolean;
  /** 임시 저장에 실패했으면 최신 내용을 불러오는 순간 내 글이 사라진다 */
  draftFailed: boolean;
  onClose: () => void;
  onReload: () => void;
}

export const ConflictDialog = ({
  open,
  draftFailed,
  onClose,
  onReload,
}: ConflictDialogProps) => (
  <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>다른 곳에서 먼저 수정됐습니다</AlertDialogTitle>
        <AlertDialogDescription>
          {draftFailed
            ? '임시 저장을 하지 못했습니다. 내용을 복사해 둔 뒤 최신 내용을 불러오세요.'
            : '저장하지 않았습니다. 내 내용은 임시 저장에 남아 있고, 최신 내용을 불러온 뒤 이어서 쓸지 고를 수 있어요.'}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>닫기</AlertDialogCancel>
        <AlertDialogAction onClick={onReload}>
          최신 내용 불러오기
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
