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
} from '@/components/ui/alert-dialog.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { toast } from '@/components/ui/toast.tsx';
import { useDeleteTicket } from '@/features/ticket/api/useTickets.ts';
import {
  TICKET_DELETE_FAILURE_MESSAGE,
  TICKET_DELETE_SUCCESS_MESSAGE,
} from '@/features/ticket/constants/apiMessage.ts';

interface DeleteTicketDialogProps {
  onClose: () => void;
  onDeleted?: () => void; // 삭제 성공 시에만 호출 (상세 페이지에서 목록으로 이동할 때 사용)
  ticketId: number;
  ticketTitle: string;
  subtaskCount?: number; // 있으면 함께 삭제된다는 안내를 보여준다
}

export const DeleteTicketDialog = ({
  onClose,
  onDeleted,
  ticketId,
  ticketTitle,
  subtaskCount = 0,
}: DeleteTicketDialogProps) => {
  const deleteTicket = useDeleteTicket();

  const handleDelete = async () => {
    try {
      await deleteTicket.mutateAsync({ ticketId });
      toast.add({
        type: 'success',
        description: TICKET_DELETE_SUCCESS_MESSAGE,
      });
      onDeleted?.();
      onClose();
    } catch (error) {
      console.error(error);
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : TICKET_DELETE_FAILURE_MESSAGE,
        priority: 'high',
      });
    }
  };

  return (
    <AlertDialog open={true} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <PixelIcon name="alert" className="text-destructive" />
          </AlertDialogMedia>
          <AlertDialogTitle>티켓을 삭제하시겠습니까?</AlertDialogTitle>
          <AlertDialogDescription>
            티켓: [{ticketTitle}]가 삭제됩니다.
            {subtaskCount > 0 &&
              ` 서브태스크 ${subtaskCount}개도 함께 삭제됩니다.`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteTicket.isPending}>
            취소
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteTicket.isPending}
          >
            {deleteTicket.isPending ? '삭제 중...' : '삭제'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
