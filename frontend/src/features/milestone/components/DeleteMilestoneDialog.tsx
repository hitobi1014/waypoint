import { TriangleAlert } from 'lucide-react';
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

interface DeleteMilestoneDialogProps {
  milestone: Milestone | null;
  isDeleting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const DeleteMilestoneDialog = ({
  milestone,
  isDeleting,
  onConfirm,
  onClose,
}: DeleteMilestoneDialogProps) => (
  <AlertDialog
    open={!!milestone}
    onOpenChange={(open) => !open && !isDeleting && onClose()}
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogMedia>
          <TriangleAlert className="text-destructive" />
        </AlertDialogMedia>
        <AlertDialogTitle>마일스톤을 삭제하시겠습니까?</AlertDialogTitle>
        <AlertDialogDescription>
          <strong>"{milestone?.title}"</strong> 마일스톤이 삭제됩니다.
          <br />
          <span className="text-destructive">
            이 작업은 되돌릴 수 없습니다.
          </span>
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel className="cursor-pointer" disabled={isDeleting}>
          취소
        </AlertDialogCancel>
        <AlertDialogAction
          className="cursor-pointer"
          variant="destructive"
          onClick={onConfirm}
          disabled={isDeleting}
        >
          {isDeleting ? '삭제 중...' : '삭제'}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
