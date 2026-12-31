import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button.tsx';
import { AccountPlan } from '@/features/cloud/components/AccountInfo.tsx';
import { CloudDialog } from '@/features/cloud/components/CloudDialog.tsx';
import { LoginTag } from '@/features/cloud/components/LoginTag.tsx';
import {
  CLOUD_ENVIRONMENT_LABEL,
  CLOUD_ROLE_LABEL,
} from '@/features/cloud/constants/cloud.ts';
import type { CloudUsage } from '@/features/cloud/types.ts';
import { formatPrice } from '@/features/cloud/utils/billing.ts';
import type { UsageGroup } from '@/features/cloud/utils/cloudView.ts';

interface UsageDetailDialogProps {
  group: UsageGroup;
  onEdit: (usage: CloudUsage) => void;
  onClose: () => void;
}

export const UsageDetailDialog = ({
  group,
  onEdit,
  onClose,
}: UsageDetailDialogProps) => {
  const { project, role, name, account, usages } = group;
  const price = formatPrice(usages[0]);

  return (
    <CloudDialog
      title={`${project.name} ${CLOUD_ROLE_LABEL[role]}`}
      onClose={onClose}
    >
      <dl className="[&_dt]:text-muted-foreground grid grid-cols-[5rem_minmax(0,1fr)] gap-y-3">
        <dt>플랫폼</dt>
        <dd className="break-words">
          {account.platform}
          {name !== account.platform && ` · ${name}`}
        </dd>
        <dt>계정</dt>
        <dd>
          <LoginTag account={account} full />
        </dd>
        <dt>플랜</dt>
        <dd>
          <AccountPlan account={account} />
        </dd>
        {price && (
          <>
            <dt>요금</dt>
            <dd className="text-tone-khaki-ink">{price}</dd>
          </>
        )}
      </dl>
      {usages.map((usage) => (
        <UsageLinks
          key={usage.id}
          usage={usage}
          accountConsoleUrl={account.consoleUrl}
          onEdit={() => onEdit(usage)}
        />
      ))}
    </CloudDialog>
  );
};

interface UsageLinksProps {
  usage: CloudUsage;
  accountConsoleUrl: string | null;
  onEdit: () => void;
}

/** 항목 하나의 환경, 갱신일, 메모와 바로가기 */
const UsageLinks = ({ usage, accountConsoleUrl, onEdit }: UsageLinksProps) => {
  const links = [
    { label: '서비스', href: usage.serviceUrl },
    // 항목에 콘솔 주소가 없으면 계정의 콘솔로 간다
    { label: '콘솔', href: usage.consoleUrl ?? accountConsoleUrl },
    { label: '로그', href: usage.logUrl },
  ].flatMap(({ label, href }) => (href ? [{ label, href }] : []));

  return (
    <section className="border-px-line flex flex-col gap-3 border-t-2 border-dashed pt-3">
      <div className="flex items-center justify-between gap-2">
        <h3>
          {CLOUD_ENVIRONMENT_LABEL[usage.environment]}
          {usage.renewsOn && (
            <span className="text-muted-foreground ml-3">
              {usage.renewsOn} 갱신
            </span>
          )}
        </h3>
        <Button variant="ghost" size="sm" onClick={onEdit}>
          <PixelIcon name="edit" className="size-4" />
          수정
        </Button>
      </div>
      {usage.memo && (
        <p className="text-muted-foreground break-words whitespace-pre-wrap">
          {usage.memo}
        </p>
      )}
      {links.length > 0 ? (
        <div className="grid grid-cols-3 gap-2">
          {links.map(({ label, href }) => (
            <Button
              key={label}
              variant="outline"
              className="px-2"
              nativeButton={false}
              render={
                <a href={href} target="_blank" rel="noopener noreferrer" />
              }
            >
              <PixelIcon name="external-link" className="size-4" />
              {label}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">등록한 바로가기 없음</p>
      )}
    </section>
  );
};
