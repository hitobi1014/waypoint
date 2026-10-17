import { Controller, type Control, type FieldError } from 'react-hook-form';
import { CustomDatePicker } from '@/components/CustomDatePicker.tsx';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import {
  Field,
  FieldDescription,
  FieldError as FieldErrorMessage,
} from '@/components/ui/field';
import type { MilestoneFormValues } from '@/features/milestone/schemas/milestoneSchema.ts';

interface MilestoneDateFieldsProps {
  control: Control<MilestoneFormValues>;
  dueDateError?: FieldError;
}

export const MilestoneDateFields = ({
  control,
  dueDateError,
}: MilestoneDateFieldsProps) => {
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-4">
        <Field>
          <CustomFieldLabel>시작일</CustomFieldLabel>
          <Controller
            name="startDate"
            control={control}
            render={({ field }) => (
              <CustomDatePicker
                value={field.value ?? undefined}
                onChange={(date) => field.onChange(date ?? null)}
              />
            )}
          />
        </Field>
        <Field>
          <CustomFieldLabel>종료일</CustomFieldLabel>
          <Controller
            name="dueDate"
            control={control}
            render={({ field }) => (
              <CustomDatePicker
                value={field.value ?? undefined}
                onChange={(date) => field.onChange(date ?? null)}
              />
            )}
          />
          <FieldErrorMessage errors={[dueDateError]} />
        </Field>
      </div>
      <FieldDescription>
        비워두면 목록에 '기간 미정'으로 표시돼요.
      </FieldDescription>
    </div>
  );
};
