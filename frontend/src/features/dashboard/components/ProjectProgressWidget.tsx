import { DashboardWidget } from '@/features/dashboard/components/DashboardWidget.tsx';
import { Link } from 'react-router-dom';
import { useProjects } from '@/features/project/api/useProjects.ts';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { Badge } from '@/components/ui/badge';
import {
  PROJECT_STATUS_CONFIG,
  PROJECT_STATUS_ORDER,
  type ProjectStatus,
} from '@/features/project/constants/projectStatus.ts';
import { getProgressColor } from '@/features/project/utils/progressUtils.ts';

const EXCLUDE_PROJECT_STATUS_CONFIG: ProjectStatus[] = [
  'COMPLETED',
  'ARCHIVED',
];

export const ProjectProgressWidget = () => {
  const { data: projects, isPending, isError, refetch } = useProjects();
  const displayProjects = projects
    ?.filter((p) => !EXCLUDE_PROJECT_STATUS_CONFIG.includes(p.status))
    .sort(
      (a, b) => PROJECT_STATUS_ORDER[a.status] - PROJECT_STATUS_ORDER[b.status],
    );

  return (
    <DashboardWidget
      title={'프로젝트 진행률'}
      isPending={isPending}
      isError={isError && projects === undefined}
      onRetry={() => refetch()}
      isEmpty={displayProjects?.length === 0}
      emptyMessage={'프로젝트가 없습니다.'}
      action={
        <Link to="/projects" className="text-primary text-sm">
          프로젝트 보기
        </Link>
      }
    >
      <ScrollArea viewportClassName="max-h-70">
        <ul className="flex flex-col gap-1 pr-3">
          {displayProjects?.map((project) => {
            const config = PROJECT_STATUS_CONFIG[project.status];
            return (
              <li key={project.id}>
                <Link
                  to={`/projects/${project.id}`}
                  className="hover:bg-accent block px-2 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 flex-1 items-center gap-x-2">
                      <span className="truncate">{project.name}</span>
                      <Badge className={config.badgeClassName}>
                        {config.label}
                      </Badge>
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {project.progress}%
                    </span>
                  </div>
                  <PixelBar
                    value={project.progress}
                    label={`${project.name} 진행률`}
                    fillClassName={getProgressColor(project.progress)}
                    className="mt-2"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </DashboardWidget>
  );
};
