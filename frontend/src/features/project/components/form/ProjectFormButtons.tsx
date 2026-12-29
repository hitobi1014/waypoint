import { SubmitShortcutHint } from '@/components/SubmitShortcutHint.tsx';
import { Button } from '@/components/ui/button';
import { SUBMIT_KEYS } from '@/lib/platform.ts';
import { cn } from '@/lib/utils.ts';
import type { FormMode } from '@/types/form.ts';

interface ProjectFormButtonsProps {
  mode: FormMode;
  isSubmitting: boolean;
  onCancel: () => void;
  // 모바일 하단 바: 버튼을 가로로 채우고(취소 1 : 확인 2) 안내 문구는 숨긴다
  stretch?: boolean;
}

export const ProjectFormButtons = ({
  mode,
  isSubmitting,
  onCancel,
  stretch = false,
}: ProjectFormButtonsProps) => {
  return (
    <div className="flex w-full items-center gap-4">
      {mode === 'create' && !stretch && (
        <span className="text-muted-foreground">
          생성 후 프로젝트 상세로 이동해요
        </span>
      )}
      <div
        className={cn(
          'flex items-center gap-4',
          stretch ? 'flex-1' : 'ml-auto',
        )}
      >
        <Button
          type="button"
          variant="outline"
          className={cn(stretch && 'flex-1')}
          onClick={onCancel}
        >
          취소
        </Button>
        <Button
          type="submit"
          className={cn(stretch && 'flex-[2]')}
          disabled={isSubmitting}
          aria-keyshortcuts={SUBMIT_KEYS}
        >
          {isSubmitting
            ? mode === 'create'
              ? '생성 중...'
              : '저장 중...'
            : mode === 'create'
              ? '생성'
              : '저장'}
          <SubmitShortcutHint />
        </Button>
      </div>
    </div>
  );
};
