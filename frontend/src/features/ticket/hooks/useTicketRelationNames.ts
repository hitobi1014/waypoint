import { useProjects } from '@/features/project/api/useProjects.ts';
import { useMilestones } from '@/features/milestone/api/useMilestones.ts';
import type { Ticket } from '@/features/ticket/types.ts';

// 티켓 상세 응답에는 projectId/milestoneId만 있어서, 이름은 프로젝트·마일스톤 목록 캐시에서 찾는다.
// (수정 폼의 프로젝트·마일스톤 필드가 쓰는 쿼리와 같아 추가 요청은 거의 없다)
export const useTicketRelationNames = (ticket: Ticket | undefined) => {
  const { data: projects = [] } = useProjects();
  const { data: milestones = [] } = useMilestones(ticket?.projectId);

  const projectName = projects.find((p) => p.id === ticket?.projectId)?.name;
  const milestoneTitle = milestones.find(
    (m) => m.id === ticket?.milestoneId,
  )?.title;

  return { projectName, milestoneTitle };
};
