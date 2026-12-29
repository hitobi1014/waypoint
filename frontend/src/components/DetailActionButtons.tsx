import type { ComponentProps } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button';
import { usePageShortcuts } from '@/hooks/usePageShortcuts.ts';

// 상세 페이지 헤더의 수정/삭제 버튼. 프로젝트·티켓·마일스톤이 같은 모양을 쓴다.

/** 수정 페이지로 이동하는 링크 버튼 (단축키 E) */
export const EditLinkButton = ({ to }: { to: string }) => {
  const navigate = useNavigate();
  usePageShortcuts([
    { code: 'KeyE', keyText: 'E', label: '수정', action: () => navigate(to) },
  ]);

  return (
    <Button
      variant="outline"
      nativeButton={false}
      aria-keyshortcuts="E"
      render={<Link to={to} />}
    >
      <PixelIcon name="edit" />
      수정
    </Button>
  );
};

/** 휴지통 아이콘만 있는 삭제 버튼. 다이얼로그 trigger 로도 쓴다 (props 를 그대로 받는다) */
export const DeleteIconButton = (props: ComponentProps<typeof Button>) => (
  <Button variant="destructive" size="icon" aria-label="삭제" {...props}>
    <PixelIcon name="trash" />
  </Button>
);
