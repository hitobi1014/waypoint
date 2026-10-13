import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import { type ProjectListItem } from '@/features/project/types.ts';
import { Calendar, CheckCircle, ListTodo } from 'lucide-react';
import { PROJECT_STATUS_CONFIG } from '@/features/project/constants/projectStatus.ts';
import ProjectProgressBar from '@/features/project/components/ProjectProgressBar.tsx';
import CustomBadge from '@/components/CustomBadge.tsx';

interface ProjectCardProps {
  project: ProjectListItem;
  onClick?: () => void;
}

export function ProjectCard({ project, onClick }: ProjectCardProps) {
  const statusInfo = PROJECT_STATUS_CONFIG[project.status];
  const updatedDate = format(new Date(project.updatedAt), 'PPP', {
    locale: ko,
  });

  return (
    <Card
      className="cursor-pointer transition-shadow hover:shadow-md"
      onClick={onClick}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <h3 className="text-lg font-semibold">{project.name}</h3>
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
        <div className="text-muted-foreground flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1">
            <CheckCircle className="h-4 w-4" />
            <span>{project.milestoneCount} 마일스톤</span>
          </div>
          <div className="flex items-center gap-1">
            <ListTodo className="h-4 w-4" />
            <span>{project.ticketCount} 티켓</span>
          </div>
        </div>

        {/* Last Updated */}
        <div className="text-muted-foreground flex items-center gap-1 text-xs">
          <Calendar className="h-3 w-3" />
          <span>최종 업데이트: {updatedDate}</span>
        </div>
      </CardContent>
    </Card>
  );
}
