import { useState } from 'react';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LabelBadge } from '@/features/label/components/LabelBadge.tsx';
import type { Label } from '@/features/label/types.ts';

interface LabelRowProps {
  label: Label;
  onClick: (label: Label) => void;
  onDelete: (label: Label) => void;
}

export const LabelRow = ({ label, onClick, onDelete }: LabelRowProps) => {
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <TableRow className="cursor-pointer" onClick={() => onClick(label)}>
      <TableCell>
        <LabelBadge name={label.name} color={label.color} />
      </TableCell>
      <TableCell className="text-muted-foreground max-w-0 truncate">
        {label.description ?? (
          <span className="text-muted-foreground/60">설명 없음</span>
        )}
      </TableCell>
      {/* 메뉴/삭제 확인창(포털 포함)의 클릭이 행 클릭(수정)으로 번지지 않게 차단 */}
      <TableCell className="w-12" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${label.name} 라벨 메뉴`}
              />
            }
          >
            <PixelIcon name="more" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <PixelIcon name="trash" className="size-4" />
              삭제
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogMedia>
                <PixelIcon name="alert" className="text-destructive" />
              </AlertDialogMedia>
              <AlertDialogTitle>라벨을 삭제할까요?</AlertDialogTitle>
              <AlertDialogDescription>
                "{label.name}" 라벨을 삭제할까요? 이 라벨이 붙은 티켓에서도
                제거됩니다.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  setDeleteOpen(false);
                  onDelete(label);
                }}
              >
                삭제
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
};
