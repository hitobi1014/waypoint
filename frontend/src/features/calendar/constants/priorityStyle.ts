import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';

// 이벤트 왼쪽 막대 색. 칩 배경/글자는 TICKET_PRIORITY_CONFIG.badgeClassName을 재사용한다.
// Tailwind가 소스에서 클래스를 찾을 수 있도록 완성된 문자열로 적는다. (`border-tone-${x}-solid` 금지)
export const TICKET_BAR_CONFIG: Record<
  TicketPriority,
  { barClassName: string }
> = {
  LOW: { barClassName: 'border-tone-neutral-solid' },
  MEDIUM: { barClassName: 'border-tone-navy-solid' },
  HIGH: { barClassName: 'border-tone-amber-solid' },
  URGENT: { barClassName: 'border-tone-danger-solid' },
};
