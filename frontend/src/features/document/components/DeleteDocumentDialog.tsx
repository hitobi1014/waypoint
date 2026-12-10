import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { DeleteIconButton } from '@/components/DetailActionButtons.tsx';
import { toast } from '@/components/ui/toast.tsx';
import {
  useDeleteDocument,
  useRestoreDocument,
} from '@/features/document/api/useDocuments.ts';
import type { DocumentDetail } from '@/features/document/types.ts';

// 실행 취소를 누를 시간이 필요해서 기본(3초)보다 길게 둔다
const UNDO_TIMEOUT_MS = 8000;

interface DeleteDocumentDialogProps {
  document: DocumentDetail;
  onDeleted: () => void;
}

export const DeleteDocumentDialog = ({
  document,
  onDeleted,
}: DeleteDocumentDialogProps) => {
  const [open, setOpen] = useState(false);
  const deleteDocument = useDeleteDocument();
  const restoreDocument = useRestoreDocument();

  // 삭제하면 이 컴포넌트는 사라지지만, 토스트의 버튼은 남아서 이 함수를 부른다
  const restore = async () => {
    try {
      await restoreDocument.mutateAsync(document.id);
      toast.add({ type: 'success', description: '문서를 되살렸습니다' });
    } catch (error) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : '문서를 되살리지 못했습니다',
        priority: 'high',
      });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteDocument.mutateAsync(document);
      const toastId = toast.add({
        description: '문서를 삭제했습니다',
        timeout: UNDO_TIMEOUT_MS,
        actionProps: {
          children: '실행 취소',
          onClick: () => {
            toast.close(toastId); // 두 번 누르지 않게 바로 닫는다
            void restore();
          },
        },
      });
      setOpen(false);
      onDeleted();
    } catch (error) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : '문서를 삭제하지 못했습니다',
        priority: 'high',
      });
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={<DeleteIconButton aria-label="문서 삭제" />}
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>문서를 삭제하시겠습니까?</AlertDialogTitle>
          <AlertDialogDescription>
            <strong>"{document.title}"</strong> 문서가 목록에서 사라집니다.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteDocument.isPending}>
            취소
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteDocument.isPending}
          >
            {deleteDocument.isPending ? '삭제 중...' : '삭제'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
