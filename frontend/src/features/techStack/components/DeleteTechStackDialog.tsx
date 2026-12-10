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
import { DeleteIconButton } from '@/components/DetailActionButtons.tsx';
import { toast } from '@/components/ui/toast.tsx';
import { useDeleteTechStack } from '@/features/techStack/api/useTechStacks.ts';
import type { TechStack } from '@/features/techStack/types.ts';

interface DeleteTechStackDialogProps {
  target: TechStack;
  onDeleted: () => void;
}

export const DeleteTechStackDialog = ({
  target,
  onDeleted,
}: DeleteTechStackDialogProps) => {
  const deleteTechStack = useDeleteTechStack();

  const handleDelete = async () => {
    try {
      await deleteTechStack.mutateAsync(target.id);
      toast.add({ description: `${target.name} 삭제됨` });
      onDeleted();
    } catch (error) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : '삭제하지 못했습니다',
        priority: 'high',
      });
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <DeleteIconButton type="button" aria-label={`${target.name} 삭제`} />
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>기술을 삭제하시겠습니까?</AlertDialogTitle>
          <AlertDialogDescription>
            <strong>"{target.name}"</strong> 항목은 되살릴 수 없습니다.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>취소</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteTechStack.isPending}
          >
            삭제
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
