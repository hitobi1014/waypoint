import NewProjectButton from '@/features/project/components/NewProjectButton.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';

export default function EmptyProject() {
  return (
    <PixelState
      state="empty"
      className="border-px-line min-h-100 border-2 border-dashed py-12"
      title="아직 프로젝트가 없어요"
      description="첫 프로젝트를 만들어 작업을 정리해보세요"
      action={<NewProjectButton />}
    />
  );
}
