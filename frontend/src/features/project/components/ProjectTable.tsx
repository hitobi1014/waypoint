import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { NewFeedbackCount } from '@/features/feedback/components/NewFeedbackCount.tsx';
import { IdBadge } from '@/components/IdBadge.tsx';
import type { ProjectListItem } from '@/features/project/types.ts';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { PROJECT_STATUS_CONFIG } from '@/features/project/constants/projectStatus.ts';
import { getProgressColor } from '@/features/project/utils/progressUtils.ts';

interface ProjectTableProps {
  projects: ProjectListItem[];
  /** 프로젝트 ID -> 새 의견 수 */
  newFeedbackCounts: Map<number, number>;
  onProjectClick?: (project: ProjectListItem) => void;
}

export function ProjectTable({
  projects,
  newFeedbackCounts,
  onProjectClick,
}: ProjectTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>ID</TableHead>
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
          const statusInfo = PROJECT_STATUS_CONFIG[project.status];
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
              tabIndex={0}
              className="cursor-pointer"
              onClick={() => onProjectClick?.(project)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onProjectClick?.(project);
              }}
            >
              <TableCell>
                <IdBadge type="project" id={project.id} />
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  {project.name}
                  <NewFeedbackCount
                    count={newFeedbackCounts.get(project.id)}
                    showLabel
                  />
                </div>
              </TableCell>
              <TableCell className="text-center">
                <Badge className={statusInfo.badgeClassName}>
                  {statusInfo.label}
                </Badge>
              </TableCell>
              <TableCell className="text-center">
                <div className="flex items-center gap-2">
                  <PixelBar
                    value={project.progress}
                    label={`${project.name} 진행률`}
                    fillClassName={getProgressColor(project.progress)}
                    segments={10}
                    // 좁은 화면에서도 칸이 보이는 폭. 넘치면 표가 가로로 스크롤된다
                    className="min-w-28"
                  />
                  <span className="tabular-nums">{project.progress}%</span>
                </div>
              </TableCell>
              <TableCell className="text-right">
                {project.milestoneCount}
              </TableCell>
              <TableCell className="text-right">
                {project.ticketCount}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {updatedDate}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
