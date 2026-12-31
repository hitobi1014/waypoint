import { useNavigate } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useNewFeedbackCounts } from '@/features/feedback/api/useFeedback.ts';
import { ProjectCard } from '@/features/project/components/ProjectCard.tsx';
import { ProjectTable } from '@/features/project/components/ProjectTable.tsx';
import type { ProjectListItem } from '@/features/project/types.ts';
import { useProjects } from '@/features/project/api/useProjects.ts';
import { useProjectUIStore } from '@/features/project/store.ts';
import EmptyProject from '@/features/project/components/EmptyProject.tsx';
import NewProjectButton from '@/features/project/components/NewProjectButton.tsx';
import { getToggleButtonClass } from '@/components/common/styles.ts';

export function ProjectList() {
  const { data: projects = [], isLoading, isError, refetch } = useProjects();
  const { byProject: newFeedbackCounts } = useNewFeedbackCounts();
  const navigate = useNavigate();
  const { viewMode, setViewMode } = useProjectUIStore();
  const handleProjectClick = (project: ProjectListItem) => {
    navigate(`/projects/${project.id}`);
  };

  return (
    <div className="p-4 md:p-8">
      {/* Header */}
      <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-foreground text-xl">Projects</h1>
          <p className="text-muted-foreground mt-1">
            {isLoading
              ? '불러오는 중...'
              : `전체 ${projects.length}개 프로젝트`}
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center justify-between gap-4">
          <div className="bg-px-inset pixel-border pixel-border-strong flex gap-1 p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={getToggleButtonClass(viewMode === 'grid')}
            >
              <PixelIcon name="layout" className="size-4" />
              그리드
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={getToggleButtonClass(viewMode === 'list')}
            >
              <PixelIcon name="list" className="size-4" />
              리스트
            </button>
          </div>
          <NewProjectButton />
        </div>
      </header>

      {/* Content */}
      {isLoading ? (
        <section
          aria-label="프로젝트 불러오는 중"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </section>
      ) : isError && projects.length === 0 ? (
        <PixelState
          state="error"
          title="프로젝트 목록을 불러오지 못했습니다."
          action={
            <Button variant="outline" onClick={() => refetch()}>
              다시 시도
            </Button>
          }
        />
      ) : projects.length === 0 ? (
        <EmptyProject />
      ) : viewMode === 'grid' ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              newFeedbackCount={newFeedbackCounts.get(project.id)}
              onClick={() => handleProjectClick(project)}
            />
          ))}
        </section>
      ) : (
        <ProjectTable
          projects={projects}
          newFeedbackCounts={newFeedbackCounts}
          onProjectClick={handleProjectClick}
        />
      )}
    </div>
  );
}
