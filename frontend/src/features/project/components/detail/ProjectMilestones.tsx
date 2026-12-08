import type { MilestoneDetail } from '@/features/milestone/types.ts';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import { MilestoneItem } from '@/features/project/components/milestones/MilestoneItem.tsx';
import { Link } from 'react-router-dom';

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
          {/*TODO 마일스톤 view 이동 변경하기*/}
          <Link
            to={`/projects/${id}/milestones`}
            className="hover:text-foreground text-tone-navy-ink flex cursor-pointer items-center gap-2"
          >
            전체 보기
          </Link>
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-4">
        {milestones.map((milestone) => (
          <MilestoneItem key={milestone.id} milestone={milestone} />
        ))}
      </CardContent>
    </Card>
  );
};
