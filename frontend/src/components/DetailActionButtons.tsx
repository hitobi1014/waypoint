import type { ComponentProps } from 'react';
import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button';

// 상세 페이지 헤더의 수정/삭제 버튼. 프로젝트·티켓·마일스톤이 같은 모양을 쓴다.

/** 수정 페이지로 이동하는 링크 버튼 */
export const EditLinkButton = ({ to }: { to: string }) => (
  <Button variant="outline" nativeButton={false} render={<Link to={to} />}>
    <PixelIcon name="edit" />
    수정
  </Button>
);

/** 휴지통 아이콘만 있는 삭제 버튼. 다이얼로그 trigger 로도 쓴다 (props 를 그대로 받는다) */
export const DeleteIconButton = (props: ComponentProps<typeof Button>) => (
  <Button variant="destructive" size="icon" aria-label="삭제" {...props}>
    <PixelIcon name="trash" />
  </Button>
);
