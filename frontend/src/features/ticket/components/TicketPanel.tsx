import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { TicketForm } from '@/features/ticket/components/TicketForm.tsx';
import { useTicket } from '@/features/ticket/api/useTickets.ts';
import type { FormMode } from '@/types/form.ts';

interface TicketPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: FormMode;
  ticketId?: number; // edit 모드에서 상세 조회할 티켓
  projectId?: number; // 특정 프로젝트에서 생성 시 기본값
}

const TicketPanel = ({
  open,
  onOpenChange,
  mode,
  ticketId,
  projectId,
}: TicketPanelProps) => {
  const isEdit = mode === 'edit';
  // 캐시된 값으로 폼을 먼저 채우면 이후 refetch 결과가 반영되지 않으므로 isFetching까지 로딩 취급
  const {
    data: ticket,
    isFetching,
    isError,
  } = useTicket(open && isEdit ? ticketId : undefined);

  const renderBody = () => {
    if (!isEdit) {
      return (
        <TicketForm
          mode="create"
          projectId={projectId}
          onClose={() => onOpenChange(false)}
        />
      );
    }
    if (!open) return null; // 닫힘 애니메이션 중 에러 문구가 비치지 않도록
    if (isFetching) return <TicketPanelSkeleton />;
    if (isError || !ticket) {
      return (
        <p className="text-muted-foreground p-4">티켓을 불러올 수 없습니다.</p>
      );
    }
    return (
      <TicketForm
        key={ticket.id}
        mode="edit"
        initialData={ticket}
        onClose={() => onOpenChange(false)}
      />
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[35%] sm:w-[40%] md:w-[35%]">
        <SheetHeader className="border-b">
          <SheetTitle>{isEdit ? '티켓 수정' : '새 티켓 만들기'}</SheetTitle>
        </SheetHeader>
        {renderBody()}
      </SheetContent>
    </Sheet>
  );
};

const TicketPanelSkeleton = () => (
  <div className="space-y-4 px-4 py-2">
    <Skeleton className="h-9 w-full" />
    <Skeleton className="h-24 w-full" />
    <Skeleton className="h-9 w-full" />
    <Skeleton className="h-9 w-full" />
    <Skeleton className="h-9 w-full" />
  </div>
);

export default TicketPanel;
