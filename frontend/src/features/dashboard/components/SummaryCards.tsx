import { useProjects } from '@/features/project/api/useProjects.ts';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import { StatCard } from '@/features/project/components/StatCard.tsx';
import { getDaysUntil } from '@/utils/dateUtils.ts';
import { getMainTickets } from '@/features/dashboard/utils/dashboardTickets.ts';

export const SummaryCards = () => {
  const { data: projects } = useProjects();
  const { data: tickets } = useTickets();
  const mainTickets = tickets && getMainTickets(tickets);

  const activeProjectCount =
    projects?.filter((p) => p.status === 'ACTIVE').length.toString() ?? '-';

  const incompleteTickets =
    mainTickets?.filter((t) => t.status !== 'DONE').length.toString() ?? '-';

  const ticketsDueWithin7Days =
    mainTickets
      ?.filter((t) => {
        if (t.dueDate == null) return false;
        const diff = getDaysUntil(t.dueDate);
        return t.status !== 'DONE' && 0 <= diff && diff <= 7;
      })
      .length.toString() ?? '-';

  const overdueTickets =
    mainTickets
      ?.filter((t) => {
        if (t.dueDate == null) return false;
        const diff = getDaysUntil(t.dueDate);
        return t.status !== 'DONE' && diff < 0;
      })
      .length.toString() ?? '-';

  const hasOverdue = Number(overdueTickets) > 0;

  return (
    <>
      <StatCard
        icon="folder"
        value={activeProjectCount}
        label="진행 중 프로젝트"
        suffix={'개'}
      />
      <StatCard
        icon="list"
        value={incompleteTickets}
        label="미완료 티켓"
        suffix={'건'}
      />
      <StatCard
        icon="clock"
        value={ticketsDueWithin7Days}
        label="7일 내 마감"
        suffix={'건'}
      />
      {/* 기한 초과가 있을 때만 위험 색 + 경고 아이콘으로 강조 */}
      <StatCard
        icon={hasOverdue ? 'alert' : 'check'}
        iconClassName={hasOverdue ? 'text-tone-danger-solid' : undefined}
        valueClassName={hasOverdue ? 'text-tone-danger-ink' : undefined}
        value={overdueTickets}
        label="기한 초과"
        suffix={'건'}
      />
    </>
  );
};
