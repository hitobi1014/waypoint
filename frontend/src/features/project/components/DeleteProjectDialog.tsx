import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/components/ui/toast.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { useDeleteProject } from '@/features/project/api/useProjects.ts';
import { Input } from '@/components/ui/input';
import { Field, FieldLabel } from '@/components/ui/field.tsx';

interface DeleteProjectDialogProps {
  projectId: number;
  projectName: string;
  ticketCount: number;
  milestoneCount: number;
  documentCount: number;
  trigger: React.ReactElement;
}

export function DeleteProjectDialog({
  projectId,
  projectName,
  ticketCount,
  milestoneCount,
  documentCount,
  trigger,
}: DeleteProjectDialogProps) {
  const [open, setOpen] = useState(false);
  const [confirmName, setConfirmName] = useState('');
  const deleteProject = useDeleteProject();
  const isDeleting = deleteProject.isPending;
  const navigate = useNavigate();

  const isConfirmNameMatch = confirmName === projectName;

  const handleDelete = async () => {
    if (!isConfirmNameMatch) return;

    try {
      await deleteProject.mutateAsync(projectId);
      toast.add({ description: '프로젝트가 삭제되었습니다' });
      setOpen(false);
      navigate('/projects', { replace: true });
    } catch (error: unknown) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error
            ? error.message
            : '프로젝트 삭제에 실패했습니다. 다시 시도해주세요.',
        priority: 'high',
      });
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (isDeleting) return;
        setOpen(isOpen);
        if (!isOpen) {
          // 모달 닫힐 때 입력값 초기화
          setTimeout(() => setConfirmName(''), 300);
        }
      }}
    >
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <PixelIcon name="alert" className="text-destructive" />
          </AlertDialogMedia>
          <AlertDialogTitle>프로젝트를 삭제하시겠습니까?</AlertDialogTitle>
          <AlertDialogDescription>
            <strong>"{projectName}"</strong> 프로젝트가 영구적으로 삭제됩니다.
            <br />이 프로젝트에는 <strong>{ticketCount}개의 티켓</strong>,{' '}
            <strong>{milestoneCount}개의 마일스톤</strong>,{' '}
            <strong>{documentCount}개의 문서</strong>가 있습니다.
            <br />
            <span className="text-destructive">
              이 작업은 되돌릴 수 없습니다.
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <Field>
          <FieldLabel htmlFor="confirm-name">
            삭제하려면 프로젝트 이름을 입력하세요
          </FieldLabel>
          <Input
            id="confirm-name"
            type="text"
            placeholder={projectName}
            value={confirmName}
            onChange={(e) => setConfirmName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && isConfirmNameMatch && !isDeleting) {
                handleDelete();
              }
            }}
            disabled={isDeleting}
            autoFocus
          />
        </Field>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>취소</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleDelete}
            disabled={!isConfirmNameMatch || isDeleting}
          >
            {isDeleting ? '삭제 중...' : '삭제'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
