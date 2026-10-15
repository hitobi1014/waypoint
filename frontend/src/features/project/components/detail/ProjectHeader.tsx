import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface ProjectHeaderProps {
  /** 뒤로가기 링크 라벨 */
  backLabel: string;
  /** 뒤로가기 이동 경로 */
  backTo: string;
  /** 제목 (h1) */
  title: string;
  /** 제목 우측 영역 (뱃지 등) */
  titleAddon?: ReactNode;
  /** 우측 액션 영역 (버튼 등) */
  actions?: ReactNode;
}

export const ProjectHeader = ({
  backLabel,
  backTo,
  title,
  titleAddon,
  actions,
}: ProjectHeaderProps) => {
  return (
    <header>
      <Link
        to={backTo}
        className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-2"
      >
        <ArrowLeft className="h-4 w-4" />
        {backLabel}
      </Link>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-foreground text-3xl font-bold">{title}</h1>
          {titleAddon}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
};
