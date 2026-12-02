import { DashboardLayout } from '@/features/dashboard/components/DashboardLayout.tsx';
import { SummaryCards } from '@/features/dashboard/components/SummaryCards.tsx';
import { DueTicketsWidget } from '@/features/dashboard/components/DueTicketsWidget.tsx';
import { InProgressWidget } from '@/features/dashboard/components/InProgressWidget.tsx';
import { ProjectProgressWidget } from '@/features/dashboard/components/ProjectProgressWidget.tsx';
import { TicketStatusWidget } from '@/features/dashboard/components/TicketStatusWidget.tsx';

const DashboardPage = () => {
  return (
    <div className="p-8">
      <header className="mb-6">
        <h1 className="text-foreground text-3xl font-bold">대시보드</h1>
        <p className="text-muted-foreground mt-1">
          최근 프로젝트, 할당된 티켓, 통계 등
        </p>
      </header>
      <DashboardLayout summary={<SummaryCards />}>
        <DueTicketsWidget />
        <InProgressWidget />
        <ProjectProgressWidget />
        <TicketStatusWidget />
      </DashboardLayout>
    </div>
  );
};

export default DashboardPage;
