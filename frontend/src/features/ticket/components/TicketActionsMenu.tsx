import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_VALUES,
  type TicketStatus,
} from '@/features/ticket/constants/ticketStatus.ts';

interface TicketActionsMenuProps {
  onDelete: () => void;
  /** 주어지면 모바일에서 "상태 변경" 메뉴를 보여준다 (길게 눌러 드래그의 대안) */
  currentStatus?: TicketStatus;
  onStatusChange?: (status: TicketStatus) => void;
}

export const TicketActionsMenu = ({
  onDelete,
  currentStatus,
  onStatusChange,
}: TicketActionsMenuProps) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="티켓 메뉴"
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <PixelIcon name="more" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        {onStatusChange && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="md:hidden">
              상태 변경
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {TICKET_STATUS_VALUES.filter(
                (status) => status !== currentStatus,
              ).map((status) => (
                <DropdownMenuItem
                  key={status}
                  onClick={() => onStatusChange(status)}
                >
                  {TICKET_STATUS_CONFIG[status].label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          삭제
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
