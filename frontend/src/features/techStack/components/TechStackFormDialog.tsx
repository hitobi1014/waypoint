import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { TechStackForm } from '@/features/techStack/components/TechStackForm.tsx';
import type { TechCategory } from '@/features/techStack/constants/techCategory.ts';
import type { TechStack } from '@/features/techStack/types.ts';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';

/** null 이면 닫힘 */
export type TechStackEditor = {
  target?: TechStack;
  category?: TechCategory;
} | null;

interface TechStackFormDialogProps {
  projectId: number;
  editor: TechStackEditor;
  onClose: () => void;
}

/** PC 는 다이얼로그, 모바일은 바텀 시트 */
export const TechStackFormDialog = ({
  projectId,
  editor,
  onClose,
}: TechStackFormDialogProps) => {
  const isMobile = useIsMobile();
  const title = editor?.target ? '기술 수정' : '기술 추가';
  const onOpenChange = (open: boolean) => !open && onClose();

  const form = editor && (
    <TechStackForm
      projectId={projectId}
      target={editor.target}
      initialCategory={editor.category}
      onClose={onClose}
    />
  );

  if (isMobile) {
    return (
      <Sheet open={!!editor} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {form}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={!!editor} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
};
