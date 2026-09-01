import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { type Project } from '@/features/project/types.ts';
import { Calendar, CheckCircle, ListTodo } from 'lucide-react';
import { cn } from '@/lib/utils.ts';
import { getProgressColor } from '@/features/project/utils/progressUtils.ts';
import { ProgressLabel, ProgressValue } from '@/components/ui/progress.tsx';
import { Progress } from '@/components/ui/progress';
import { PROJECT_STATUS_CONFIG } from '@/features/project/constants/projectStatus.ts';

interface ProjectCardProps {
  project: Project;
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
          <Badge
            variant="outline"
            className={cn(statusInfo.badgeClassName, 'font-bold')}
          >
            {statusInfo.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <Progress
          value={project.progress}
          indicatorClassName={cn(getProgressColor(project.progress))}
        >
          <ProgressLabel className="text-muted-foreground text-sm">
            진행률
          </ProgressLabel>
          <ProgressValue />
        </Progress>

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
