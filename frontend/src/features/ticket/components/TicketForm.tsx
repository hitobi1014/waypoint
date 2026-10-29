import { FormProvider } from 'react-hook-form';
import { SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { TicketFormFields } from '@/features/ticket/components/TicketFormFields.tsx';
import { useTicketForm } from '@/features/ticket/hooks/useTicketForm.ts';
import type { FormMode } from '@/types/form.ts';
import type { Ticket } from '@/features/ticket/types.ts';

interface TicketFormProps {
  mode: FormMode;
  initialData?: Ticket; // edit: 상세 조회가 끝난 데이터 (defaultValues는 마운트 시점에만 적용됨)
  projectId?: number;
  onClose: () => void;
}

export const TicketForm = ({
  mode,
  initialData,
  projectId,
  onClose,
}: TicketFormProps) => {
  const { form, onSubmit } = useTicketForm({
    mode,
    initialData,
    projectId,
    onSuccess: onClose,
  });

  return (
    <FormProvider {...form}>
      <form
        onSubmit={onSubmit}
        className="flex h-full flex-col space-y-4 px-4 py-2"
      >
        <TicketFormFields isProjectDisabled={mode === 'edit'} />

        <SheetFooter className="border-t p-4">
          <div className="flex w-full items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              취소
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {mode === 'create' ? '생성' : '수정'}
            </Button>
          </div>
        </SheetFooter>
      </form>
    </FormProvider>
  );
};
