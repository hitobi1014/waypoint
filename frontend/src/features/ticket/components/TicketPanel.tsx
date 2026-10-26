import type { Ticket } from '@/features/ticket/types.ts';
import * as React from 'react';
import { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { FormProvider } from 'react-hook-form';
import { TicketFormFields } from '@/features/ticket/components/TicketFormFields.tsx';
import type { FormMode } from '@/types/form.ts';
import { useTicketForm } from '@/features/ticket/hooks/useTicketForm.ts';

interface TicketPanelProps {
  mode?: FormMode;
  initialData?: Ticket;
  trigger?: React.ReactElement;
  projectId?: number; // 특정 프로젝트에서 생성 시 필요
}

const TicketPanel = ({
  mode = 'create',
  trigger,
  projectId,
  initialData,
}: TicketPanelProps) => {
  const [open, setOpen] = useState(false);
  const { form, onSubmit } = useTicketForm({
    mode,
    initialData,
    projectId,
    onSuccess: () => setOpen(false),
  });

  // 취소/오버레이/ESC 등 어떤 경로로 닫혀도 입력값 초기화
  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) form.reset();
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      {/* Trigger: 외부에서 전달받은 버튼 */}
      {trigger && <SheetTrigger render={trigger} />}
      <SheetContent side="right" className="w-[35%] sm:w-[40%] md:w-[35%]">
        <SheetHeader className="border-b">
          <SheetTitle>
            {mode === 'create' ? '새 티켓 만들기' : '티켓 수정'}
          </SheetTitle>
        </SheetHeader>

        {/* Form Content */}
        <FormProvider {...form}>
          <form
            onSubmit={onSubmit}
            className="flex h-full flex-col space-y-4 px-4 py-2"
          >
            <TicketFormFields />

            <SheetFooter className="border-t p-4">
              <div className="flex w-full items-center justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                >
                  취소
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {mode === 'create' ? '생성' : '수정'}
                </Button>
              </div>
            </SheetFooter>
          </form>
        </FormProvider>
      </SheetContent>
    </Sheet>
  );
};

export default TicketPanel;
