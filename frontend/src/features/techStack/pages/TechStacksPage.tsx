import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useTechStacks } from '@/features/techStack/api/useTechStacks.ts';
import { TechStackCategoryPanel } from '@/features/techStack/components/TechStackCategoryPanel.tsx';
import {
  TechStackFormDialog,
  type TechStackEditor,
} from '@/features/techStack/components/TechStackFormDialog.tsx';
import { groupByCategory } from '@/features/techStack/utils/groupByCategory.ts';
import { parseId } from '@/utils/parseId.ts';

const TechStacksPage = () => {
  const projectId = parseId(useParams().projectId)!; // 상위 ProjectLayout 이 확인한다
  const { data: stacks, isLoading, isError } = useTechStacks(projectId);
  const [editor, setEditor] = useState<TechStackEditor>(null);

  const renderContent = () => {
    if (isLoading) return <Skeleton className="h-64" />;
    if (isError || !stacks) {
      return (
        <PixelState state="error" title="기술스택을 불러오지 못했습니다." />
      );
    }
    if (stacks.length === 0) {
      return (
        <PixelState
          state="empty"
          title="아직 등록한 기술이 없습니다."
          description="이 프로젝트에 쓰는 언어, 프레임워크, 인프라를 남겨 보세요."
          action={<Button onClick={() => setEditor({})}>기술 추가</Button>}
        />
      );
    }
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground">{stacks.length}개 기술</p>
          <Button onClick={() => setEditor({})}>기술 추가</Button>
        </div>
        {/* columns: 높이가 다른 패널을 빈틈 없이 두 열로 쌓는다 */}
        <div className="gap-6 md:columns-2">
          {groupByCategory(stacks).map((group) => (
            <div key={group.category} className="mb-6 break-inside-avoid p-0.5">
              <TechStackCategoryPanel
                group={group}
                onAdd={() => setEditor({ category: group.category })}
                onEdit={(target) => setEditor({ target })}
              />
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <>
      {renderContent()}
      <TechStackFormDialog
        projectId={projectId}
        editor={editor}
        onClose={() => setEditor(null)}
      />
    </>
  );
};

export default TechStacksPage;
