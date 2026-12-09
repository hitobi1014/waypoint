import type { ReactNode } from 'react';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';

interface MyMenuGroupProps {
  title: string;
  children: ReactNode;
}

// MY 페이지의 메뉴 묶음. 새 메뉴는 그룹 안에 행을 추가하면 된다
export const MyMenuGroup = ({ title, children }: MyMenuGroupProps) => (
  <PixelPanel title={title} bodyClassName="p-0">
    <div className="divide-px-line flex flex-col divide-y-2 divide-dashed">
      {children}
    </div>
  </PixelPanel>
);
