import * as React from 'react';

interface DashboardLayoutProps {
  summary: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardLayout = ({
  summary,
  children,
}: DashboardLayoutProps) => {
  return (
    <div className="@container flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 @2xl:grid-cols-4">{summary}</div>
      <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-2">{children}</div>
    </div>
  );
};
