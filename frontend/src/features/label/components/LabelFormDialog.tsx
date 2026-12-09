import type { KeyboardEvent } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FieldError, FieldGroup } from '@/components/ui/field';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/components/ui/toast.tsx';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { LabelBadge } from '@/features/label/components/LabelBadge.tsx';
import { LabelColorField } from '@/features/label/components/LabelColorField.tsx';
import { LabelFormFooter } from '@/features/label/components/LabelFormFooter.tsx';
import {
  useCreateLabel,
  useUpdateLabel,
} from '@/features/label/api/useLabels.ts';
import { DEFAULT_LABEL_COLOR } from '@/features/label/constants.ts';
import {
  LABEL_DESCRIPTION_MAX_LENGTH,
  LABEL_NAME_MAX_LENGTH,
  type LabelFormValues,
  labelSchema,
} from '@/features/label/schemas/labelSchema.ts';
import type { Label } from '@/features/label/types.ts';
import { isMac } from '@/lib/platform.ts';
import type { FormMode } from '@/types/form.ts';

interface LabelFormDialogProps {
  mode: FormMode;
  initialLabel?: Label;
  initialName?: string; // create: 이름 기본값 (예: 검색어)
  onCreated?: (label: Label) => void; // create 성공 시 생성된 라벨 전달
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SUCCESS_MESSAGE: Record<FormMode, string> = {
  create: '😎 라벨 생성 성공',
  edit: '✅ 라벨 수정 성공',
};

const FAILURE_MESSAGE: Record<FormMode, string> = {
  create: '라벨 생성에 실패했습니다',
  edit: '라벨 수정에 실패했습니다',
};

// 열릴 때마다 폼이 초기화되도록 부모에서 key를 부여해 마운트한다
export const LabelFormDialog = ({
  mode,
  initialLabel,
  initialName,
  onCreated,
  open,
  onOpenChange,
}: LabelFormDialogProps) => {
  const createLabel = useCreateLabel();
  const updateLabel = useUpdateLabel();

  const form = useForm<LabelFormValues>({
    resolver: zodResolver(labelSchema),
    defaultValues: {
      name: initialLabel?.name ?? initialName ?? '',
      description: initialLabel?.description ?? '',
      color: initialLabel?.color ?? DEFAULT_LABEL_COLOR,
    },
  });
  const {
    formState: { errors, isSubmitting },
  } = form;
  const name = useWatch({ control: form.control, name: 'name' });
  const color = useWatch({ control: form.control, name: 'color' });

  const onSubmit = async (data: LabelFormValues) => {
    const dto = {
      name: data.name,
      description: data.description?.trim() || null,
      color: data.color.toUpperCase(),
    };

    try {
      if (mode === 'create') {
        const created = await createLabel.mutateAsync(dto);
        onCreated?.(created);
      } else {
        await updateLabel.mutateAsync({ id: initialLabel!.id, data: dto });
      }
      toast.add({ type: 'success', description: SUCCESS_MESSAGE[mode] });
      onOpenChange(false);
    } catch (error: unknown) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : FAILURE_MESSAGE[mode],
        priority: 'high',
      });
    }
  };

  // Cmd/Ctrl + Enter 제출 (한글 IME 조합 중에는 무시)
  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.nativeEvent.isComposing || event.key !== 'Enter') return;
    if (!(isMac ? event.metaKey : event.ctrlKey)) return;
    event.preventDefault();
    void form.handleSubmit(onSubmit)();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-md:top-auto max-md:bottom-0 max-md:left-0 max-md:max-h-[90dvh] max-md:w-full max-md:max-w-full max-md:translate-x-0 max-md:translate-y-0 max-md:pb-[calc(1rem+env(safe-area-inset-bottom))] md:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? '새 라벨 만들기' : '라벨 수정'}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            // 포털로 렌더링돼도 React 이벤트는 부모 트리로 전파된다:
            // 티켓 폼 안에서 열린 경우 바깥 폼이 같이 제출되지 않게 막는다
            event.stopPropagation();
            void form.handleSubmit(onSubmit)(event);
          }}
          onKeyDown={handleKeyDown}
          className="space-y-4"
        >
          {/* 미리보기 */}
          <div className="bg-muted flex h-16 items-center justify-center">
            {name.trim() ? (
              <LabelBadge name={name.trim()} color={color} />
            ) : (
              <span className="text-muted-foreground border-2 border-dashed px-3 py-0.5">
                라벨 미리보기
              </span>
            )}
          </div>

          <FieldGroup>
            <Field>
              <CustomFieldLabel htmlFor="label-name" required>
                이름
              </CustomFieldLabel>
              <Input
                id="label-name"
                placeholder="예: 버그"
                maxLength={LABEL_NAME_MAX_LENGTH}
                autoFocus
                {...form.register('name')}
              />
              <FieldError errors={[errors.name]} />
            </Field>

            <Field>
              <CustomFieldLabel htmlFor="label-description">
                설명
              </CustomFieldLabel>
              <Textarea
                id="label-description"
                placeholder="어떤 티켓에 붙이는 라벨인지 적어두세요"
                maxLength={LABEL_DESCRIPTION_MAX_LENGTH}
                {...form.register('description')}
              />
              <FieldError errors={[errors.description]} />
            </Field>

            <Field>
              <CustomFieldLabel>색상</CustomFieldLabel>
              <Controller
                control={form.control}
                name="color"
                render={({ field }) => (
                  <LabelColorField
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              />
              <FieldError errors={[errors.color]} />
            </Field>
          </FieldGroup>

          <LabelFormFooter
            mode={mode}
            isSubmitting={isSubmitting}
            onCancel={() => onOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
};
