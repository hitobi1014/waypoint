import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils.ts';

export const ProjectTabs = ({ projectId }: { projectId: number }) => {
  const tabs = [
    { to: `/projects/${projectId}`, label: '개요', end: true },
    { to: `/projects/${projectId}/documents`, label: '문서', end: false },
    {
      to: `/projects/${projectId}/tech-stacks`,
      label: '기술스택',
      end: false,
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
              'flex min-h-11 flex-1 items-center justify-center border-b-4 border-transparent px-6 md:flex-none',
              isActive
                ? 'bg-px-inset text-primary border-primary'
                : 'text-muted-foreground hover:text-foreground',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
};
