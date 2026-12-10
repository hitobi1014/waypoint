import { Link } from 'react-router-dom';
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
import { DOCUMENT_TEMPLATES } from '@/features/document/constants/templates.ts';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';

interface TemplatePickerProps {
  projectId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** 새 문서의 템플릿 고르기. PC 는 다이얼로그, 모바일은 바텀 시트 */
export const TemplatePicker = ({
  projectId,
  open,
  onOpenChange,
}: TemplatePickerProps) => {
  const isMobile = useIsMobile();

  const options = (
    <ul className="flex flex-col gap-3">
      {DOCUMENT_TEMPLATES.map((template) => (
        <li key={template.key}>
          <Link
            to={`/projects/${projectId}/documents/new?template=${template.key}`}
            className="bg-px-inset pixel-border hover:pixel-border-mint flex min-h-14 flex-col justify-center gap-1 px-3 py-2"
          >
            <span className="text-primary">{template.name}</span>
            <span className="text-muted-foreground">
              {template.description}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>새 문서</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {options}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>새 문서</DialogTitle>
        </DialogHeader>
        {options}
      </DialogContent>
    </Dialog>
  );
};
