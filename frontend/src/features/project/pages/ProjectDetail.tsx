import { useParams } from 'react-router-dom';
import { useProject } from '@/features/project/api/useProjects.ts';
import ProjectStats from '@/features/project/components/detail/ProjectStats.tsx';
import { ProjectInfoCard } from '@/features/project/components/detail/ProjectInfoCard.tsx';
import { ProjectMilestones } from '@/features/project/components/detail/ProjectMilestones.tsx';
import { ProjectTickets } from '@/features/project/components/detail/ProjectTickets.tsx';
import type { StatCardProps } from '@/features/project/types.ts';
import { formatDDay } from '@/utils/dateUtils.ts';
import { TechStackSummary } from '@/features/techStack/components/TechStackSummary.tsx';
import { GithubInfoCard } from '@/features/project/components/detail/GithubInfoCard.tsx';

// 프로젝트의 개요 탭. 로딩과 에러는 상위 ProjectLayout 이 처리한다
const ProjectDetail = () => {
  const projectId = Number(useParams<{ projectId: string }>().projectId);
  const { data: project } = useProject(projectId);

  if (!project) return null;

  const stats: StatCardProps[] = [
    {
      label: '진행률',
      value: project.statistics.progress.toString(),
      suffix: '%',
      icon: 'level',
    },
    {
      label: '티켓',
      value: `${project.statistics.doneTickets} / ${project.statistics.totalTickets}`,
      icon: 'list',
    },
    {
      label: '마일스톤',
      value: project.statistics.totalMilestones.toString(),
      suffix: '개',
      icon: 'checkbox-on',
    },
    {
      label: '남은 기간',
      icon: 'clock',
      value: formatDDay(project.statistics.daysUntilDue),
      valueClassName:
        project.statistics.daysUntilDue !== null &&
        project.statistics.daysUntilDue < 0
          ? 'text-destructive'
          : undefined,
    },
  ];

  return (
    <>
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
          <TechStackSummary projectId={project.id} />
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
    </>
  );
};

export default ProjectDetail;
