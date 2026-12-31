import { Link, Outlet, useMatch, useParams } from 'react-router-dom';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useProject } from '@/features/project/api/useProjects.ts';
import { DeleteProjectDialog } from '@/features/project/components/DeleteProjectDialog.tsx';
import {
  DeleteIconButton,
  EditLinkButton,
} from '@/components/DetailActionButtons.tsx';
import CustomBadge from '@/components/CustomBadge.tsx';
import { cn } from '@/lib/utils.ts';
import { PROJECT_STATUS_CONFIG } from '@/features/project/constants/projectStatus.ts';
import { ProjectHeader } from '@/features/project/components/detail/ProjectHeader.tsx';
import { ProjectTabs } from '@/features/project/components/detail/ProjectTabs.tsx';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';

// 개요 / 문서 탭이 함께 쓰는 헤더
const ProjectLayout = () => {
  const params = useParams();
  const projectId = Number(params.projectId);
  const { data: project, isLoading, isError } = useProject(projectId);
  const isMobile = useIsMobile();
  // 문서 탭에는 문서의 수정/삭제가 있어, 헷갈리지 않게 프로젝트 버튼은 개요 탭에만 둔다
  const isOverview = useMatch('/projects/:projectId') !== null;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-4 md:p-8">
        <Skeleton className="h-10 w-1/3" />
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="p-4 md:p-8">
        <PixelState
          state="error"
          title="프로젝트를 찾을 수 없습니다."
          action={
            <Link to="/projects" className="text-primary hover:underline">
              프로젝트 목록으로 돌아가기
            </Link>
          }
        />
      </div>
    );
  }

  // 모바일의 문서 보기는 별도 화면이라 프로젝트 헤더와 탭을 감춘다.
  // 트리 모양을 바꾸면 Outlet 아래가 새로 만들어져 검색어 같은 상태가 사라지므로 감추기만 한다
  const showHeader = !(isMobile && params.documentId);

  return (
    <div className="p-4 md:p-8">
      {showHeader && (
        <>
          <ProjectHeader
            backLabel="Projects"
            backTo="/projects"
            title={project.name}
            mobileActionsOnTop
            titleAddon={
              <CustomBadge
                label={PROJECT_STATUS_CONFIG[project.status].label}
                className={cn(
                  PROJECT_STATUS_CONFIG[project.status].badgeClassName,
                )}
              />
            }
            actions={
              isOverview ? (
                <>
                  <EditLinkButton to={`/projects/${project.id}/edit`} />
                  <DeleteProjectDialog
                    projectId={project.id}
                    projectName={project.name}
                    ticketCount={project.statistics.totalTickets}
                    milestoneCount={project.statistics.totalMilestones}
                    documentCount={project.statistics.totalDocuments}
                    trigger={<DeleteIconButton aria-label="프로젝트 삭제" />}
                  />
                </>
              ) : (
                // 탭을 바꿀 때 제목 줄 높이가 달라지지 않게 버튼만큼 비워 둔다
                <div className="h-11" />
              )
            }
          />
          <ProjectTabs projectId={project.id} />
        </>
      )}
      <main className={cn(showHeader && 'mt-6')}>
        <Outlet />
      </main>
    </div>
  );
};

export default ProjectLayout;
