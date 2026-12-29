import { TableCell, TableRow } from '@/components/ui/table.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';

interface TicketTableSkeletonProps {
  /** 표의 전체 컬럼 수. 헤더와 같은 개수의 셀을 그려 레이아웃이 튀지 않게 한다. */
  columnCount: number;
  rowCount?: number;
}

export const TicketTableSkeleton = ({
  columnCount,
  rowCount = 5,
}: TicketTableSkeletonProps) => {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, rowIndex) => (
        <TableRow key={rowIndex} className="hover:bg-transparent">
          {Array.from({ length: columnCount }).map((_, columnIndex) => (
            <TableCell key={columnIndex}>
              {/* 둘째 컬럼(제목)은 넓게, 나머지는 짧게 */}
              <Skeleton
                className={columnIndex === 1 ? 'h-4 w-40' : 'h-4 w-16'}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
};
