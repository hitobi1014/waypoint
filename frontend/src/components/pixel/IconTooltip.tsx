import type { ReactElement, ReactNode } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip.tsx';

interface IconTooltipProps {
  label: string;
  /** 이름이 이미 화면에 보이면 true. 요소는 그대로 두고 툴팁만 끈다 */
  disabled?: boolean;
  /** 실제로 그릴 요소 (Link, Button) */
  render: ReactElement;
  children: ReactNode;
}

/** 아이콘만 보이는 사이드바 항목의 이름을 오른쪽에 띄운다 */
export const IconTooltip = ({
  label,
  disabled = false,
  render,
  children,
}: IconTooltipProps) => (
  <Tooltip disabled={disabled}>
    <TooltipTrigger render={render}>{children}</TooltipTrigger>
    <TooltipContent side="right" sideOffset={12}>
      {label}
    </TooltipContent>
  </Tooltip>
);
