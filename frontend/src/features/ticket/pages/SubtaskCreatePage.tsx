import { useMilestones } from '@/features/milestone/api/useMilestones.ts';
import { useTicket } from '@/features/ticket/api/useTickets.ts';
import { useTicketIdParam } from '@/features/ticket/hooks/useTicketIdParam.ts';
import { TicketFormPage } from '@/features/ticket/components/TicketFormPage.tsx';
import {
  TicketNotFound,
  TicketPageSkeleton,
} from '@/features/ticket/components/TicketPageState.tsx';

// /tickets/:ticketId/subtasks/new — :ticketId는 부모 티켓
const SubtaskCreatePage = () => {
  const parentId = useTicketIdParam();
  const { data: parent, isLoading, isError } = useTicket(parentId);

  // 폼 기본값은 마운트 때 한 번만 정해지므로, 부모 마일스톤의 상태를 먼저 알아야 한다
  const { data: milestones = [], isLoading: isMilestonesLoading } =
    useMilestones(parent?.projectId);

  if (isLoading || isMilestonesLoading) return <TicketPageSkeleton />;
  // 서브태스크 아래에는 서브태스크를 만들 수 없다 (1 depth)
  if (isError || !parent || parent.parentTicketId != null) {
    return <TicketNotFound />;
  }

  // 완료된 마일스톤은 물려받지 않는다
  const isDoneMilestone =
    milestones.find((m) => m.id === parent.milestoneId)?.status === 'DONE';

  return (
    <TicketFormPage
      key={parent.id}
      mode="create"
      parentTicket={isDoneMilestone ? { ...parent, milestoneId: null } : parent}
      backTo={`/tickets/${parent.id}`}
      backLabel="티켓 상세"
    />
  );
};

export default SubtaskCreatePage;
