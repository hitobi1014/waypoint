import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import type { Project, ProjectListItem } from '@/features/project/types.ts';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils.ts';
import { getProgressColor } from '@/features/project/utils/progressUtils.ts';

interface ProjectTableProps {
  projects: ProjectListItem[];
  onProjectClick?: (project: ProjectListItem) => void;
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

export function ProjectTable({ projects, onProjectClick }: ProjectTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="text-center">프로젝트명</TableHead>
          <TableHead className="text-center">상태</TableHead>
          <TableHead className="text-center">진행률</TableHead>
          <TableHead className="text-center">마일스톤</TableHead>
          <TableHead className="text-center">티켓</TableHead>
          <TableHead className="text-center">최종 업데이트</TableHead>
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
              <TableCell className="text-center">
                <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              </TableCell>
              <TableCell className="text-center">
                <Progress
                  value={project.progress}
                  indicatorClassName={cn(getProgressColor(project.progress))}
                />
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
