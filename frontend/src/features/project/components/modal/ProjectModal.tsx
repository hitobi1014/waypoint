import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { useState } from 'react';
import { ProjectForm } from '@/features/project/components/modal/ProjectForm.tsx';
import type { ProjectDetail } from '@/features/project/types.ts';
import type { FormMode } from '@/types/form.ts';

interface ProjectModalProps {
  mode?: FormMode;
  initialData?: ProjectDetail;
  trigger?: React.ReactElement;
}

export function ProjectModal({
  mode = 'create',
  initialData,
  trigger,
}: ProjectModalProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button>
              <PixelIcon name="plus" className="size-4" />
              <p className="font-bold">새 프로젝트</p>
            </Button>
          )
        }
      />
      {/* 화면 높이를 넘지 않도록 제한하고, 스크롤은 ProjectForm 본문에서 처리 */}
      <DialogContent
        className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-125"
        showCloseButton={true}
      >
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? '새 프로젝트 만들기' : '프로젝트 수정'}
          </DialogTitle>
        </DialogHeader>
        {/* 모달이 닫히면 언마운트되어 열 때마다 폼이 새로 만들어진다 */}
        <ProjectForm
          mode={mode}
          initialData={initialData}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
