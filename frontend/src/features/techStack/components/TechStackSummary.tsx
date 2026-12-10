import { PanelActionLink } from '@/components/pixel/PanelActionLink.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { useTechStacks } from '@/features/techStack/api/useTechStacks.ts';
import { TECH_CATEGORY_LABEL } from '@/features/techStack/constants/techCategory.ts';
import { groupByCategory } from '@/features/techStack/utils/groupByCategory.ts';

/** 개요 탭의 기술스택 요약 (보기 전용) */
export const TechStackSummary = ({ projectId }: { projectId: number }) => {
  const { data: stacks, isLoading, isError } = useTechStacks(projectId);

  const renderContent = () => {
    if (isLoading || isError || !stacks?.length) {
      return (
        <p className="text-muted-foreground">
          {isLoading
            ? '불러오는 중...'
            : isError
              ? '기술스택을 불러오지 못했습니다.'
              : '등록한 기술이 없습니다.'}
        </p>
      );
    }
    return (
      <dl className="flex flex-col gap-3">
        {groupByCategory(stacks).map((group) => (
          <div key={group.category} className="flex items-baseline gap-3">
            <dt className="text-muted-foreground w-24 shrink-0">
              {TECH_CATEGORY_LABEL[group.category]}
            </dt>
            <dd className="flex min-w-0 flex-wrap gap-2">
              {group.items.map((stack) => (
                <span
                  key={stack.id}
                  className="bg-px-inset pixel-border px-2 break-all"
                >
                  {stack.name}
                  {stack.version && ` ${stack.version}`}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    );
  };

  return (
    <PixelPanel
      title={`기술스택 (${stacks?.length ?? 0})`}
      actions={
        <PanelActionLink to={`/projects/${projectId}/tech-stacks`}>
          관리
        </PanelActionLink>
      }
    >
      {renderContent()}
    </PixelPanel>
  );
};
