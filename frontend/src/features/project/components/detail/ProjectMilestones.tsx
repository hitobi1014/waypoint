import type { MilestoneDetail } from '@/features/milestone/types.ts';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import { MilestoneItem } from '@/features/project/components/milestones/MilestoneItem.tsx';
import { PanelActionLink } from '@/components/pixel/PanelActionLink.tsx';

interface ProjectMilestonesProps {
  id: number;
  totalMilestones: number;
  milestones: MilestoneDetail[];
}

export const ProjectMilestones = ({
  id,
  totalMilestones,
  milestones,
}: ProjectMilestonesProps) => {
  return (
    <Card className="flex flex-col gap-2">
      <CardHeader className="border-px-line border-b-2 p-4">
        <span className="flex justify-between gap-2">
          <h2 className="text-primary">마일스톤 ({totalMilestones || 0})</h2>
          <PanelActionLink to={`/projects/${id}/milestones`}>
            전체 보기
          </PanelActionLink>
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-4">
        {milestones.map((milestone) => (
          <MilestoneItem
            key={milestone.id}
            projectId={id}
            milestone={milestone}
          />
        ))}
      </CardContent>
    </Card>
  );
};
