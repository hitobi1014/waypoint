import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Calendar,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Tag,
} from 'lucide-react';
import { Separator } from '@/components/ui/separator';

// 그룹 사이에는 구분선이 표시된다
const menuGroups = [
  [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/projects', icon: FolderKanban, label: 'Projects' },
    { path: '/tickets', icon: ListTodo, label: 'Tickets' },
    { path: '/calendar', icon: Calendar, label: 'Calendar' },
  ],
  [{ path: '/labels', icon: Tag, label: 'Labels' }],
];

export default function Sidebar() {
  const location = useLocation();
  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="border-border bg-sidebar w-64 border-r">
      <div className="border-sidebar-border flex h-16 items-center border-b px-6">
        <h1 className="text-sidebar-foreground text-xl font-semibold">
          Waypoint
        </h1>
      </div>
      <nav className="flex flex-col gap-1 p-4">
        {menuGroups.map((group, groupIndex) => (
          <Fragment key={groupIndex}>
            {groupIndex > 0 && <Separator className="my-2" />}
            {group.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          </Fragment>
        ))}
      </nav>
    </aside>
  );
}
