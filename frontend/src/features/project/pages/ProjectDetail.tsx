import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useProject } from '@/features/project/api/useProjects.ts';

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
        <h1 className="text-foreground text-3xl font-bold">{}</h1>
        <p className="text-muted-foreground mt-4">
          프로젝트 상세 페이지 (ID: {id})
        </p>
        <p className="text-muted-foreground mt-2">
          칸반 보드, 마일스톤, 티켓 목록 등
        </p>
      </header>
      {project && <main>리뷰 후 구현예정</main>}
    </div>
  );
}
