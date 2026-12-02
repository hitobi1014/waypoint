import { useParams } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { useProject } from '@/features/project/api/useProjects.ts';
import { Button } from '@/components/ui/button';
import { ProjectModal } from '@/features/project/components/modal/ProjectModal.tsx';
import CustomBadge from '@/components/CustomBadge.tsx';
import { cn } from '@/lib/utils.ts';
import { PROJECT_STATUS_CONFIG } from '@/features/project/constants/projectStatus.ts';
import { ProjectHeader } from '@/features/project/components/detail/ProjectHeader.tsx';
import ProjectStats from '@/features/project/components/detail/ProjectStats.tsx';
import { ProjectInfoCard } from '@/features/project/components/detail/ProjectInfoCard.tsx';
import { ProjectMilestones } from '@/features/project/components/detail/ProjectMilestones.tsx';
import { ProjectTickets } from '@/features/project/components/detail/ProjectTickets.tsx';
import type { StatCardProps } from '@/features/project/types.ts';
import { formatDDay } from '@/utils/dateUtils.ts';
import { GithubInfoCard } from '@/features/project/components/detail/GithubInfoCard.tsx';

const ProjectDetail = () => {
  const projectId = Number(useParams<{ projectId: string }>().projectId);
  const { data: project, isLoading, isError } = useProject(projectId);

  if (isLoading) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">프로젝트를 불러오는 중...</p>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="p-8">
        <p className="text-destructive">프로젝트를 찾을 수 없습니다.</p>
      </div>
    );
  }

  const stats: StatCardProps[] = [
    {
      label: '진행률',
      value: project.statistics.progress.toString(),
      suffix: '%',
    },
    {
      label: '티켓',
      value: `${project.statistics.doneTickets} / ${project.statistics.totalTickets}`,
    },
    {
      label: '마일스톤',
      value: project.statistics.totalMilestones.toString(),
      suffix: '개',
    },
    {
      label: '남은 기간',
      value: formatDDay(project.statistics.daysUntilDue),
      valueClassName:
        project.statistics.daysUntilDue !== null &&
        project.statistics.daysUntilDue < 0
          ? 'text-destructive'
          : undefined,
    },
  ];

  return (
    <div className="p-8">
      <ProjectHeader
        backLabel="Projects"
        backTo="/projects"
        title={project.name}
        titleAddon={
          <CustomBadge
            label={PROJECT_STATUS_CONFIG[project.status].label}
            className={cn(PROJECT_STATUS_CONFIG[project.status].badgeClassName)}
          />
        }
        actions={
          <ProjectModal
            mode="edit"
            initialData={project}
            trigger={
              <Button variant="outline">
                <Pencil />
                수정
              </Button>
            }
          />
        }
      />
      <main>
        {/* Top: 프로젝트 통계 요약 정보 */}
        <ProjectStats stats={stats} />
        {/* Center: 프로젝트 정보, 마일스톤, 티켓*/}
        <div className="mt-8 grid grid-cols-1 items-start gap-8 md:grid-cols-[3fr_2fr]">
          {/*좌측: 프로젝트 설명, 마일스톤*/}
          <div className="grid gap-8">
            {/*좌측 Top: 프로젝트 설명*/}
            <ProjectInfoCard
              description={project.description}
              startDate={project.startDate}
              dueDate={project.dueDate}
              progress={project.statistics.progress}
              createdAt={project.createdAt}
              updatedAt={project.updatedAt}
            />
            {/* 좌측 Bottom: 마일스톤*/}
            <ProjectMilestones
              id={project.id}
              totalMilestones={project.statistics.totalMilestones}
              milestones={project.milestones}
            />
          </div>
          {/*우측: 티켓*/}
          <div>
            <ProjectTickets
              id={project.id}
              totalTickets={project.statistics.totalTickets}
              ticketSummary={project.ticketSummary}
              recentTickets={project.recentTickets}
            />
            <GithubInfoCard
              repoUrl={project.repoUrl}
              repoName={project.repoName}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProjectDetail;
