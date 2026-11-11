import { TableCell, TableRow } from '@/components/ui/table.tsx';

interface EmptyTicketTableProps {
  /** 표의 전체 컬럼 수. 한 셀이 가로 전체를 차지하도록 colSpan에 사용한다. */
  colSpan: number;
}

export const EmptyTicketTable = ({ colSpan }: EmptyTicketTableProps) => {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell
        colSpan={colSpan}
        className="text-muted-foreground h-40 text-center text-sm"
      >
        표시할 티켓이 없어요
      </TableCell>
    </TableRow>
  );
};
