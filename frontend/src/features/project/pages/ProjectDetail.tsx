import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil } from 'lucide-react';
import { useProject } from '@/features/project/api/useProjects.ts';
import CustomBadge from '@/components/CustomBadge.tsx';
import { cn } from '@/lib/utils.ts';
import { PROJECT_STATUS_CONFIG } from '@/features/project/constants/projectStatus.ts';
import { Button } from '@/components/ui/button';
import { ProjectModal } from '@/features/project/components/modal/ProjectModal.tsx';
import ProjectStats from '@/features/project/components/detail/ProjectStats.tsx';
import { ProjectInfoCard } from '@/features/project/components/detail/ProjectInfoCard.tsx';
import { ProjectMilestones } from '@/features/project/components/detail/ProjectMilestones.tsx';
import { ProjectTickets } from '@/features/project/components/detail/ProjectTickets.tsx';
import type { StatCardProps } from '@/features/project/types.ts';
import { formatDDay } from '@/utils/dateUtils.ts';
import { GithubInfoCard } from '@/features/project/components/detail/GithubInfoCard.tsx';

export function ProjectDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading, isError } = useProject(id);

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
      value: project.progress?.toString() || '0',
      suffix: '%',
    },
    {
      label: '티켓',
      value: `${project.doneTickets || 0} / ${project.totalTickets || 0}`,
    },
    {
      label: '마일스톤',
      value: project.totalMilestones?.toString() || '0',
      suffix: '개',
    },
    {
      label: '남은 기간',
      value: formatDDay(project.daysUntilDue),
      valueClassName:
        project.daysUntilDue !== null && project.daysUntilDue < 0
          ? 'text-destructive'
          : undefined,
    },
  ];

  return (
    <div className="p-8">
      <header>
        <button
          onClick={() => navigate('/projects')}
          className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Projects
        </button>
        {/*프로젝트 제목*/}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-foreground text-3xl font-bold">
              {project.name}
            </h1>
            <CustomBadge
              label={PROJECT_STATUS_CONFIG[project.status].label}
              className={cn(
                PROJECT_STATUS_CONFIG[project.status].badgeClassName,
              )}
            />
          </div>
          <div className="flex items-center gap-2">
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
            {/*TODO 수정예정*/}
            {/*<DeleteProjectDialog*/}
            {/*  projectId={project.id}*/}
            {/*  projectName={project.name}*/}
            {/*  ticketCount={project.ticketCount}*/}
            {/*  milestoneCount={project.milestoneCount}*/}
            {/*  trigger={*/}
            {/*    <Button variant="destructive">*/}
            {/*      <Trash />*/}
            {/*      삭제*/}
            {/*    </Button>*/}
            {/*  }*/}
            {/*/>*/}
          </div>
        </div>
      </header>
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
              progress={project.progress}
              createdAt={project.createdAt}
              updatedAt={project.updatedAt}
            />
            {/* 좌측 Bottom: 마일스톤*/}
            <ProjectMilestones
              id={project.id}
              totalMilestones={project.totalMilestones}
              milestones={project.milestones}
            />
          </div>
          {/*우측: 티켓*/}
          <div>
            <ProjectTickets
              id={project.id}
              totalTickets={project.totalTickets}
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
}
