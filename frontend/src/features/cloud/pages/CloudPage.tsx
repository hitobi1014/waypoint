import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getToggleButtonClass } from '@/components/common/styles.ts';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useCloud } from '@/features/cloud/api/useCloud.ts';
import { AccountFormDialog } from '@/features/cloud/components/AccountFormDialog.tsx';
import { AccountList } from '@/features/cloud/components/AccountList.tsx';
import { AccountTable } from '@/features/cloud/components/AccountTable.tsx';
import { CloudSummary } from '@/features/cloud/components/CloudSummary.tsx';
import { ProjectCloudList } from '@/features/cloud/components/ProjectCloudList.tsx';
import { ProjectCloudTable } from '@/features/cloud/components/ProjectCloudTable.tsx';
import { UsageDetailDialog } from '@/features/cloud/components/UsageDetailDialog.tsx';
import { UsageFormDialog } from '@/features/cloud/components/UsageFormDialog.tsx';
import type { CloudAccount, CloudUsage } from '@/features/cloud/types.ts';
import {
  buildCloudView,
  type UsageGroup,
} from '@/features/cloud/utils/cloudView.ts';
import { useProjects } from '@/features/project/api/useProjects.ts';

type ModalState =
  | { type: 'detail'; group: UsageGroup }
  | { type: 'usage'; initial: Partial<CloudUsage> }
  | { type: 'account'; target?: CloudAccount }
  | null;

export default function CloudPage() {
  const cloud = useCloud();
  const projects = useProjects();
  const [searchParams, setSearchParams] = useSearchParams();
  const [modal, setModal] = useState<ModalState>(null);
  const isAccountView = searchParams.get('view') === 'account';

  const view = useMemo(
    () =>
      cloud.data && projects.data && buildCloudView(cloud.data, projects.data),
    [cloud.data, projects.data],
  );

  const close = () => setModal(null);
  const openCreate = () =>
    setModal(
      isAccountView ? { type: 'account' } : { type: 'usage', initial: {} },
    );

  const renderBody = () => {
    if (!cloud.data || !projects.data || !view) {
      if (!cloud.isError && !projects.isError)
        return <Skeleton aria-label="불러오는 중" className="h-64" />;
      return (
        <PixelState
          state="error"
          title="클라우드 목록을 불러오지 못했습니다."
          action={
            <Button
              variant="outline"
              onClick={() => {
                void cloud.refetch();
                void projects.refetch();
              }}
            >
              다시 시도
            </Button>
          }
        />
      );
    }
    if (isAccountView) {
      if (view.platforms.length === 0)
        return <PixelState state="empty" title="등록한 계정이 없습니다." />;
      const props = {
        platforms: view.platforms,
        onSelect: (target: CloudAccount) =>
          setModal({ type: 'account', target }),
      };
      return (
        <>
          <div className="hidden md:block">
            <AccountTable {...props} />
          </div>
          <div className="md:hidden">
            <AccountList {...props} />
          </div>
        </>
      );
    }
    if (view.rows.length === 0)
      return <PixelState state="empty" title="프로젝트가 없습니다." />;
    const props = {
      view,
      onSelect: (group: UsageGroup) => setModal({ type: 'detail', group }),
      onAdd: (projectId: number, role?: CloudUsage['role']) =>
        setModal({ type: 'usage', initial: { projectId, role } }),
    };
    return (
      <>
        <div className="hidden md:block">
          <ProjectCloudTable {...props} />
        </div>
        <div className="md:hidden">
          <ProjectCloudList {...props} />
        </div>
      </>
    );
  };

  return (
    <div className="p-4 md:p-8">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-xl">클라우드</h1>
        <Button onClick={openCreate} disabled={!view}>
          <PixelIcon name="plus" />
          {isAccountView ? '새 계정' : '등록'}
        </Button>
      </header>

      <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div
          role="group"
          aria-label="보기 방식"
          className="bg-px-inset pixel-border pixel-border-strong flex gap-1 self-start p-1"
        >
          <button
            type="button"
            aria-pressed={!isAccountView}
            className={getToggleButtonClass(!isAccountView)}
            onClick={() => setSearchParams({}, { replace: true })}
          >
            프로젝트별
          </button>
          <button
            type="button"
            aria-pressed={isAccountView}
            className={getToggleButtonClass(isAccountView)}
            onClick={() =>
              setSearchParams({ view: 'account' }, { replace: true })
            }
          >
            계정별
          </button>
        </div>
        {cloud.data && <CloudSummary {...cloud.data} />}
      </div>

      {renderBody()}

      {modal?.type === 'detail' && (
        <UsageDetailDialog
          group={modal.group}
          onEdit={(usage) => setModal({ type: 'usage', initial: usage })}
          onClose={close}
        />
      )}
      {modal?.type === 'usage' && cloud.data && (
        <UsageFormDialog
          initial={modal.initial}
          accounts={cloud.data.accounts}
          projects={projects.data ?? []}
          onClose={close}
        />
      )}
      {modal?.type === 'account' && (
        <AccountFormDialog target={modal.target} onClose={close} />
      )}
    </div>
  );
}
