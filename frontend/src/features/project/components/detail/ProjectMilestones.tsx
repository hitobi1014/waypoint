import type { MilestoneDetail } from '@/features/milestone/types.ts';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import MilestoneItem from '@/features/project/components/milestones/MilestoneItem.tsx';
import { Link } from 'react-router-dom';

interface ProjectMilestonesProps {
  id: string;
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
      <CardHeader className="border-b p-4">
        <span className="flex justify-between gap-2">
          <h2 className="font-semibold">마일스톤 ({totalMilestones || 0})</h2>
          {/*TODO 마일스톤 view 이동 변경하기*/}
          <Link
            to={`/tickets?projectId=${id}`}
            className="hover:text-foreground flex cursor-pointer items-center gap-2 text-sm font-semibold text-blue-600"
          >
            전체 보기
          </Link>
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-4">
        {milestones.map((milestone) => (
          <MilestoneItem milestone={milestone} />
        ))}
      </CardContent>
    </Card>
  );
};
