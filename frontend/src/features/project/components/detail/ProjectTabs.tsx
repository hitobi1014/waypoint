import { NavLink } from 'react-router-dom';
import { useFeedbackCounts } from '@/features/feedback/api/useFeedback.ts';
import { cn } from '@/lib/utils.ts';

export const ProjectTabs = ({ projectId }: { projectId: number }) => {
  const { data: feedbackCounts } = useFeedbackCounts(projectId);
  const tabs = [
    { to: `/projects/${projectId}`, label: '개요', end: true },
    { to: `/projects/${projectId}/documents`, label: '문서', end: false },
    {
      to: `/projects/${projectId}/tech-stacks`,
      label: '기술스택',
      end: false,
    },
    {
      to: `/projects/${projectId}/feedback`,
      label: '의견',
      end: false,
      newCount: feedbackCounts?.NEW,
    },
  ];

  return (
    <nav
      aria-label="프로젝트 탭"
      className="border-px-line mt-4 flex border-b-2"
    >
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 flex-1 items-center justify-center gap-2 border-b-4 border-transparent px-1 md:flex-none md:px-6',
              isActive
                ? 'bg-px-inset text-primary border-primary'
                : 'text-muted-foreground hover:text-foreground',
            )
          }
        >
          {tab.label}
          {!!tab.newCount && (
            <span className="bg-primary text-primary-foreground px-1 leading-5">
              <span className="sr-only">새 의견 </span>
              {tab.newCount > 99 ? '99+' : tab.newCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
};
