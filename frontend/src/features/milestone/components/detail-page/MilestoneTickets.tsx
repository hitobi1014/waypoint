import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { PanelActionLink } from '@/components/pixel/PanelActionLink.tsx';

export const MilestoneTickets = () => {
  return (
    <PixelPanel
      title="연결된 티켓"
      actions={<PanelActionLink to="/tickets">보드에서 보기</PanelActionLink>}
    >
      <div>임시 껍데기</div>
    </PixelPanel>
  );
};
