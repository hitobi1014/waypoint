import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import type { Project } from '@/features/project/types.ts';
import { cn } from '@/lib/utils.ts';

interface ProjectTableProps {
  projects: Project[];
  onProjectClick?: (project: Project) => void;
}

const statusConfig: Record<
  Project['status'],
  { label: string; variant: 'default' | 'secondary' | 'outline' }
> = {
  PLANNING: { label: '계획 중', variant: 'outline' },
  ACTIVE: { label: '진행 중', variant: 'default' },
  ON_HOLD: { label: '보류', variant: 'secondary' },
  COMPLETED: { label: '완료', variant: 'default' },
  ARCHIVED: { label: '보관됨', variant: 'secondary' },
};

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

export function ProjectTable({ projects, onProjectClick }: ProjectTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>프로젝트명</TableHead>
          <TableHead>상태</TableHead>
          <TableHead className="text-right">진행률</TableHead>
          <TableHead className="text-right">마일스톤</TableHead>
          <TableHead className="text-right">티켓</TableHead>
          <TableHead>최종 업데이트</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map((project) => {
          const statusInfo = statusConfig[project.status];
          const updatedDate = new Date(project.updatedAt).toLocaleDateString(
            'ko-KR',
            {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            },
          );

          return (
            <TableRow
              key={project.id}
              className="cursor-pointer"
              onClick={() => onProjectClick?.(project)}
            >
              <TableCell className="font-medium">{project.name}</TableCell>
              <TableCell>
                <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <div className="bg-secondary h-2 w-20 overflow-hidden rounded-full">
                    <div
                      className={cn('h-full transition-all', getProgressColor(project.progress))}
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                  <span className="text-muted-foreground text-sm">
                    {project.progress}%
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-right">
                {project.milestoneCount}
              </TableCell>
              <TableCell className="text-right">
                {project.ticketCount}
              </TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {updatedDate}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
