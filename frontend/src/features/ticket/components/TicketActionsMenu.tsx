import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';

interface TicketActionsMenuProps {
  onDelete: () => void;
}

export const TicketActionsMenu = ({ onDelete }: TicketActionsMenuProps) => {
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
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          삭제
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
