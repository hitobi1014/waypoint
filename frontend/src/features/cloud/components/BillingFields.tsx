import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { CustomDatePicker } from '@/components/CustomDatePicker.tsx';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { Field, FieldError } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';
import { OptionSelect } from '@/features/cloud/components/OptionSelect.tsx';
import {
  BILLING_CYCLE_LABEL,
  BILLING_CYCLES,
  CURRENCIES,
  CURRENCY_LABEL,
} from '@/features/cloud/constants/cloud.ts';
import type { BillingFormValues } from '@/features/cloud/schemas/cloudSchema.ts';

const CURRENCY_OPTIONS = CURRENCIES.map((value) => ({
  value,
  label: CURRENCY_LABEL[value],
}));
const CYCLE_OPTIONS = BILLING_CYCLES.map((value) => ({
  value,
  label: BILLING_CYCLE_LABEL[value],
}));

interface BillingFieldsProps {
  idPrefix: string;
  priceLabel: string;
}

/** 요금과 갱신일. 계정 폼과 항목 폼이 함께 쓴다 (FormProvider 안에서) */
export const BillingFields = ({ idPrefix, priceLabel }: BillingFieldsProps) => {
  const form = useFormContext<BillingFormValues>();
  const { errors } = form.formState;
  const isFree = !useWatch({ control: form.control, name: 'price' });

  return (
    <>
      <Field>
        <CustomFieldLabel htmlFor={`${idPrefix}-price`}>
          {priceLabel}
        </CustomFieldLabel>
        <div className="grid grid-cols-3 gap-2">
          <Input
            id={`${idPrefix}-price`}
            inputMode="decimal"
            placeholder="무료"
            aria-invalid={!!errors.price}
            {...form.register('price')}
          />
          <Controller
            name="currency"
            control={form.control}
            render={({ field }) => (
              <OptionSelect
                id={`${idPrefix}-currency`}
                aria-label="통화"
                options={CURRENCY_OPTIONS}
                value={field.value}
                onValueChange={field.onChange}
                disabled={isFree}
              />
            )}
          />
          <Controller
            name="billingCycle"
            control={form.control}
            render={({ field }) => (
              <OptionSelect
                id={`${idPrefix}-cycle`}
                aria-label="요금 주기"
                options={CYCLE_OPTIONS}
                value={field.value}
                onValueChange={field.onChange}
                disabled={isFree}
              />
            )}
          />
        </div>
        <FieldError errors={[errors.price]} />
      </Field>
      <Field>
        <CustomFieldLabel>다음 갱신일</CustomFieldLabel>
        <Controller
          name="renewsOn"
          control={form.control}
          render={({ field }) => (
            <CustomDatePicker value={field.value} onChange={field.onChange} />
          )}
        />
        <FieldError errors={[errors.renewsOn]} />
      </Field>
    </>
  );
};
