import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import {
  AccountPlan,
  AccountSlots,
} from '@/features/cloud/components/AccountInfo.tsx';
import { LoginTag } from '@/features/cloud/components/LoginTag.tsx';
import type {
  AccountView,
  CloudView,
} from '@/features/cloud/utils/cloudView.ts';

export interface AccountsProps {
  platforms: CloudView['platforms'];
  onSelect: (account: AccountView) => void;
}

/** 데스크톱: 플랫폼 아래에 로그인 계정을 한 줄씩 */
export const AccountTable = ({ platforms, onSelect }: AccountsProps) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>플랫폼</TableHead>
        <TableHead>계정</TableHead>
        <TableHead>플랜</TableHead>
        <TableHead>쓰는 프로젝트</TableHead>
        <TableHead>무료 자리</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {platforms.flatMap(({ name, accounts }) =>
        accounts.map((account, index) => (
          <TableRow key={account.id}>
            {index === 0 && (
              <TableCell
                rowSpan={accounts.length}
                className="align-top whitespace-nowrap"
              >
                {name}
              </TableCell>
            )}
            <TableCell className="whitespace-nowrap">
              <button
                type="button"
                className="hover:text-primary text-left"
                aria-label={`${name} ${account.login} 수정`}
                onClick={() => onSelect(account)}
              >
                <LoginTag account={account} full />
              </button>
            </TableCell>
            <TableCell className="whitespace-nowrap">
              <AccountPlan account={account} />
            </TableCell>
            <TableCell className="break-keep whitespace-normal">
              {account.projectNames.join(', ') || (
                <span className="text-muted-foreground">-</span>
              )}
            </TableCell>
            <TableCell className="whitespace-nowrap">
              <AccountSlots account={account} />
            </TableCell>
          </TableRow>
        )),
      )}
    </TableBody>
  </Table>
);
