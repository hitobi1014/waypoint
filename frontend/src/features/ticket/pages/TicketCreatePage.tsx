import { TicketFormPage } from '@/features/ticket/components/TicketFormPage.tsx';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';

const TicketCreatePage = () => {
  // 목록에서 프로젝트를 필터링한 상태로 왔다면 (?projectId=) 그 프로젝트를 기본값으로 쓴다
  const projectId = useProjectIdParam();
  const backTo = projectId ? `/tickets?projectId=${projectId}` : '/tickets';

  return (
    <TicketFormPage
      mode="create"
      projectId={projectId}
      backTo={backTo}
      backLabel="티켓 목록"
    />
  );
};

export default TicketCreatePage;
