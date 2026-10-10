import { useNavigate } from 'react-router-dom';
import { LayoutGrid, List } from 'lucide-react';
import { ProjectCard } from '@/features/project/components/ProjectCard.tsx';
import { ProjectTable } from '@/features/project/components/ProjectTable.tsx';
import type { ProjectListItem } from '@/features/project/types.ts';
import { cn } from '@/lib/utils.ts';
import { useProjects } from '@/features/project/api/useProjects.ts';
import { useProjectUIStore } from '@/features/project/store.ts';
import EmptyProject from '@/features/project/components/EmptyProject.tsx';
import NewProjectButton from '@/features/project/components/NewProjectButton.tsx';

export function ProjectList() {
  const { data: projects = [], isLoading, isError } = useProjects();
  const navigate = useNavigate();
  const { viewMode, setViewMode } = useProjectUIStore();
  const handleProjectClick = (project: ProjectListItem) => {
    navigate(`/projects/${project.id}`);
  };

  const getToggleButtonClass = (isActive: boolean) =>
    cn(
      'flex items-center gap-1 rounded px-2 py-1 text-sm font-medium transition-colors',
      isActive
        ? 'bg-primary text-primary-foreground'
        : 'text-muted-foreground hover:text-foreground',
    );

  return (
    <div className="p-8">
      {/* Header */}
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-foreground text-3xl font-bold">Projects</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {isLoading
              ? '불러오는 중...'
              : `전체 ${projects.length}개 프로젝트`}
          </p>
        </div>

        {isError && (
          <p className="text-destructive text-sm">
            프로젝트 목록을 불러오지 못했습니다.
          </p>
        )}

        {/* View Toggle */}
        <div className="flex items-center gap-4">
          <div className="border-border flex gap-1 rounded-lg border p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={getToggleButtonClass(viewMode === 'grid')}
            >
              <LayoutGrid className="h-4 w-4" />
              그리드
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={getToggleButtonClass(viewMode === 'list')}
            >
              <List className="h-4 w-4" />
              리스트
            </button>
          </div>
          <NewProjectButton />
        </div>
      </header>

      {/* Content */}
      {projects.length === 0 ? (
        <EmptyProject />
      ) : viewMode === 'grid' ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onClick={() => handleProjectClick(project)}
            />
          ))}
        </section>
      ) : (
        <ProjectTable projects={projects} onProjectClick={handleProjectClick} />
      )}
    </div>
  );
}
