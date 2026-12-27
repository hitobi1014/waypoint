import {
  Controller,
  useWatch,
  type Control,
  type FieldError,
} from 'react-hook-form';
import { CustomDatePicker } from '@/components/CustomDatePicker.tsx';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import {
  Field,
  FieldDescription,
  FieldError as FieldErrorMessage,
} from '@/components/ui/field';
import { max, parseISO } from 'date-fns';
import { formatDisplayDate } from '@/utils/dateUtils.ts';
import type { MilestoneFormValues } from '@/features/milestone/schemas/milestoneSchema.ts';

interface MilestoneDateFieldsProps {
  control: Control<MilestoneFormValues>;
  startDateError?: FieldError;
  dueDateError?: FieldError;
  projectStartDate?: string | null;
  projectDueDate?: string | null;
}

const formatProjectPeriod = (start?: string | null, due?: string | null) => {
  if (!start && !due) return '미정';
  return `${start ? formatDisplayDate(start) : '미정'} ~ ${due ? formatDisplayDate(due) : '미정'}`;
};

export const MilestoneDateFields = ({
  control,
  startDateError,
  dueDateError,
  projectStartDate,
  projectDueDate,
}: MilestoneDateFieldsProps) => {
  // 달력에서 프로젝트 기간 밖 날짜는 선택하지 못하게 한다
  const minDate = projectStartDate ? parseISO(projectStartDate) : undefined;
  const maxDate = projectDueDate ? parseISO(projectDueDate) : undefined;
  // 종료일은 시작일부터 고를 수 있다
  const startDate = useWatch({ control, name: 'startDate' });
  const dueMinDate =
    startDate && minDate ? max([startDate, minDate]) : (startDate ?? minDate);

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-4 @4xl:grid-cols-1">
        <Field>
          <CustomFieldLabel>시작일</CustomFieldLabel>
          <Controller
            name="startDate"
            control={control}
            render={({ field }) => (
              <CustomDatePicker
                value={field.value ?? undefined}
                onChange={(date) => field.onChange(date ?? null)}
                minDate={minDate}
                maxDate={maxDate}
              />
            )}
          />
          <FieldErrorMessage errors={[startDateError]} />
        </Field>
        <Field>
          <CustomFieldLabel>종료일</CustomFieldLabel>
          <Controller
            name="dueDate"
            control={control}
            render={({ field }) => (
              <CustomDatePicker
                // 시작일이 바뀌면 달력이 처음 여는 달을 다시 계산
                key={startDate?.getTime() ?? 'none'}
                value={field.value ?? undefined}
                onChange={(date) => field.onChange(date ?? null)}
                minDate={dueMinDate}
                maxDate={maxDate}
              />
            )}
          />
          <FieldErrorMessage errors={[dueDateError]} />
        </Field>
      </div>
      <FieldDescription>
        프로젝트 기간: {formatProjectPeriod(projectStartDate, projectDueDate)}
        <br />
        마일스톤 기간이 프로젝트 기간을 벗어나면 저장할 수 없어요. 비워두면
        목록에 '기간 미정'으로 표시돼요.
      </FieldDescription>
    </div>
  );
};
