import { Mascot } from '@/components/pixel/Mascot.tsx';
import { PlayerStatusSlot } from '@/features/dashboard/components/PlayerStatusSlot.tsx';
import { DashboardLayout } from '@/features/dashboard/components/DashboardLayout.tsx';
import { SummaryCards } from '@/features/dashboard/components/SummaryCards.tsx';
import { DueTicketsWidget } from '@/features/dashboard/components/DueTicketsWidget.tsx';
import { InProgressWidget } from '@/features/dashboard/components/InProgressWidget.tsx';
import { ProjectProgressWidget } from '@/features/dashboard/components/ProjectProgressWidget.tsx';
import { TicketStatusWidget } from '@/features/dashboard/components/TicketStatusWidget.tsx';

const DashboardPage = () => {
  return (
    <div className="p-4 md:p-8">
      <header className="mb-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Mascot state="idle" scale={4} decorative />
          <div>
            <h1 className="text-foreground text-xl">대시보드</h1>
            <p className="text-muted-foreground">
              오늘의 할 일과 진행 상황을 한눈에
            </p>
          </div>
        </div>
        {/* 레벨/EXP 자리 (게임화 기능은 이번 범위 아님) */}
        <PlayerStatusSlot />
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
