import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, List } from 'lucide-react';
import { ProjectCard } from '@/features/project/components/ProjectCard.tsx';
import { ProjectTable } from '@/features/project/components/ProjectTable.tsx';
import { mockProjects } from '@/features/project/mocks/projects.ts';
import type { Project } from '@/features/project/types.ts';

type ViewMode = 'grid' | 'list';
const VIEW_MODE_KEY = 'project-view-mode';

export function ProjectList() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem(VIEW_MODE_KEY);
    return (saved as ViewMode) || 'grid';
  });

  useEffect(() => {
    localStorage.setItem(VIEW_MODE_KEY, viewMode);
  }, [viewMode]);

  const handleProjectClick = (project: Project) => {
    navigate(`/projects/${project.id}`);
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-foreground text-3xl font-bold">Projects</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            전체 {mockProjects.length}개 프로젝트
          </p>
        </div>

        {/* View Toggle */}
        <div className="border-border flex gap-1 rounded-lg border p-1">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-2 rounded px-3 py-2 text-sm font-medium transition-colors ${
              viewMode === 'grid'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            그리드
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-2 rounded px-3 py-2 text-sm font-medium transition-colors ${
              viewMode === 'list'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <List className="h-4 w-4" />
            리스트
          </button>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {mockProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onClick={() => handleProjectClick(project)}
            />
          ))}
        </div>
      ) : (
        <ProjectTable
          projects={mockProjects}
          onProjectClick={handleProjectClick}
        />
      )}
    </div>
  );
}
