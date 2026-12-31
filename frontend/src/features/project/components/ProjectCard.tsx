import { formatDisplayDate } from '@/utils/dateUtils.ts';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import { type ProjectListItem } from '@/features/project/types.ts';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PROJECT_STATUS_CONFIG } from '@/features/project/constants/projectStatus.ts';
import ProjectProgressBar from '@/features/project/components/ProjectProgressBar.tsx';
import CustomBadge from '@/components/CustomBadge.tsx';
import { NewFeedbackCount } from '@/features/feedback/components/NewFeedbackCount.tsx';
import { IdBadge } from '@/components/IdBadge.tsx';

interface ProjectCardProps {
  project: ProjectListItem;
  newFeedbackCount?: number;
  onClick?: () => void;
}

export function ProjectCard({
  project,
  newFeedbackCount,
  onClick,
}: ProjectCardProps) {
  const statusInfo = PROJECT_STATUS_CONFIG[project.status];
  const updatedDate = formatDisplayDate(project.updatedAt);

  return (
    <Card
      tabIndex={0}
      className="cursor-pointer hover:[--pxb-color:var(--px-mint)]"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center gap-2">
              <IdBadge type="project" id={project.id} />
              <NewFeedbackCount count={newFeedbackCount} showLabel />
            </div>
            <h3 className="text-foreground">{project.name}</h3>
          </div>
          <CustomBadge
            label={statusInfo.label}
            className={statusInfo.badgeClassName}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <ProjectProgressBar progress={project.progress} label={'진행률'} />
        {/* Stats */}
        <div className="text-muted-foreground flex items-center gap-4">
          <div className="flex items-center gap-1">
            <PixelIcon name="checkbox-on" className="size-4" />
            <span>{project.milestoneCount} 마일스톤</span>
          </div>
          <div className="flex items-center gap-1">
            <PixelIcon name="list" className="size-4" />
            <span>{project.ticketCount} 티켓</span>
          </div>
        </div>

        {/* Last Updated */}
        <div className="text-muted-foreground flex items-center gap-1">
          <PixelIcon name="calendar" className="size-4" />
          <span>최종 업데이트: {updatedDate}</span>
        </div>
      </CardContent>
    </Card>
  );
}
