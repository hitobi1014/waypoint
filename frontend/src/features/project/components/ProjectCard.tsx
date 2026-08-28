import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import {
  type Project,
  PROJECT_STATUS_CONFIG,
} from '@/features/project/types.ts';
import { Calendar, CheckCircle, ListTodo } from 'lucide-react';
import { cn } from '@/lib/utils.ts';

interface ProjectCardProps {
  project: Project;
  onClick?: () => void;
}

// Progress bar 색상 상수 (진행률 기준)
const PROGRESS_COLORS = {
  LOW: 'bg-red-500',      // 0-30%
  MEDIUM: 'bg-yellow-500', // 30-70%
  HIGH: 'bg-green-500',    // 70-100%
} as const;

const getProgressColor = (progress: number): string => {
  if (progress < 30) return PROGRESS_COLORS.LOW;
  if (progress < 70) return PROGRESS_COLORS.MEDIUM;
  return PROGRESS_COLORS.HIGH;
};

export function ProjectCard({ project, onClick }: ProjectCardProps) {
  const statusInfo = PROJECT_STATUS_CONFIG[project.status];
  const updatedDate = format(new Date(project.updatedAt), 'PPP', {
    locale: ko,
  });
  const progressColor = getProgressColor(project.progress);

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
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">진행률</span>
            <span className="font-medium">{project.progress}%</span>
          </div>
          <div className="bg-secondary h-2 w-full overflow-hidden rounded-full">
            <div
              className={cn('h-full transition-all', progressColor)}
              style={{ width: `${project.progress}%` }}
            />
          </div>
        </div>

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
