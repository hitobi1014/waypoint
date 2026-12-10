import { DashboardQuests } from '@/features/quest/components/DashboardQuests.tsx';
import { PlayerMascot } from '@/features/player/components/PlayerMascot.tsx';
import { PlayerStatusBar } from '@/features/player/components/PlayerStatusBar.tsx';
import { DashboardLayout } from '@/features/dashboard/components/DashboardLayout.tsx';
import { SummaryCards } from '@/features/dashboard/components/SummaryCards.tsx';
import { DueTicketsWidget } from '@/features/dashboard/components/DueTicketsWidget.tsx';
import { InProgressWidget } from '@/features/dashboard/components/InProgressWidget.tsx';
import { ProjectProgressWidget } from '@/features/dashboard/components/ProjectProgressWidget.tsx';
import { TicketStatusWidget } from '@/features/dashboard/components/TicketStatusWidget.tsx';

const DashboardPage = () => {
  return (
    <div className="p-4 md:p-8">
      <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div className="flex items-center gap-4">
          <PlayerMascot state="idle" scale={4} decorative />
          <div>
            <h1 className="text-foreground text-xl">대시보드</h1>
            <p className="text-muted-foreground">
              오늘의 할 일과 진행 상황을 한눈에
            </p>
          </div>
        </div>
        <PlayerStatusBar />
      </header>
      <DashboardQuests />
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
