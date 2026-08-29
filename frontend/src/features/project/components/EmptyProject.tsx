import { FolderKanban } from 'lucide-react';
import NewProjectButton from '@/features/project/components/NewProjectButton.tsx';

export default function EmptyProject() {
  return (
    <div className="flex min-h-100 flex-col items-center justify-center rounded-lg border-2 border-dotted bg-white py-12">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-100">
        <FolderKanban className="text-primary h-6 w-6" />
      </div>
      <div className="mb-6 text-center">
        <h3 className="text-foreground mb-2 text-lg font-semibold">
          아직 프로젝트가 없어요
        </h3>
        <p className="text-muted-foreground text-sm">
          첫 프로젝트를 만들어 작업을 정리해보세요
        </p>
      </div>
      <NewProjectButton />
    </div>
  );
}
