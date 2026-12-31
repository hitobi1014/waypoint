import { SubmitShortcutHint } from '@/components/SubmitShortcutHint.tsx';
import { DeleteIconButton } from '@/components/DetailActionButtons.tsx';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { SUBMIT_KEYS } from '@/lib/platform.ts';

interface CloudFormFooterProps {
  isSubmitting: boolean;
  /** 수정할 때만. 삭제 확인 창에 보여 줄 이름과 동작 */
  deletion?: { name: string; onDelete: () => void; isPending: boolean };
}

export const CloudFormFooter = ({
  isSubmitting,
  deletion,
}: CloudFormFooterProps) => (
  <div className="flex justify-end gap-3">
    {deletion && (
      <div className="mr-auto">
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <DeleteIconButton
                type="button"
                aria-label={`${deletion.name} 삭제`}
              />
            }
          />
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>삭제하시겠습니까?</AlertDialogTitle>
              <AlertDialogDescription>
                <strong className="break-all">"{deletion.name}"</strong> 기록만
                지워지고, 실제 클라우드는 그대로입니다. 되살릴 수 없습니다.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={deletion.onDelete}
                disabled={deletion.isPending}
              >
                삭제
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    )}
    <Button
      type="submit"
      className="max-md:flex-1"
      disabled={isSubmitting}
      aria-keyshortcuts={SUBMIT_KEYS}
    >
      저장
      <SubmitShortcutHint />
    </Button>
  </div>
);
