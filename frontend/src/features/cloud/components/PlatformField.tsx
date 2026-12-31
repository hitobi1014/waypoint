import { Autocomplete } from '@base-ui/react/autocomplete';
import { Controller, useFormContext } from 'react-hook-form';
import {
  OPTION_ITEM_CLASS,
  OPTION_POPUP_CLASS,
} from '@/components/common/styles.ts';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Field, FieldError } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';
import { PLATFORM_SUGGESTIONS } from '@/features/cloud/constants/cloud.ts';
import type { CloudAccountFormValues } from '@/features/cloud/schemas/cloudSchema.ts';

const INPUT_ID = 'cloud-account-platform';

/** 추천 목록에서 고르거나 직접 적는다 */
export const PlatformField = () => {
  const { control, formState } = useFormContext<CloudAccountFormValues>();
  const { errors } = formState;

  return (
    <Field>
      <CustomFieldLabel htmlFor={INPUT_ID} required>
        플랫폼
      </CustomFieldLabel>
      <Controller
        name="platform"
        control={control}
        render={({ field }) => (
          <Autocomplete.Root
            items={PLATFORM_SUGGESTIONS}
            value={field.value}
            onValueChange={field.onChange}
            openOnInputClick
          >
            <div className="relative">
              <Autocomplete.Input
                id={INPUT_ID}
                ref={field.ref}
                onBlur={field.onBlur}
                placeholder="고르거나 직접 입력"
                aria-invalid={!!errors.platform}
                render={<Input className="pr-11" />}
              />
              <Autocomplete.Trigger
                aria-label="플랫폼 추천 목록"
                className="text-muted-foreground hover:text-primary data-popup-open:text-primary absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center data-popup-open:[&_svg]:rotate-180"
              >
                <PixelIcon name="chevron-down" className="size-4" />
              </Autocomplete.Trigger>
            </div>
            <Autocomplete.Portal>
              <Autocomplete.Positioner
                align="start"
                sideOffset={6}
                className="isolate z-50 data-empty:hidden"
              >
                <Autocomplete.Popup className={OPTION_POPUP_CLASS}>
                  <Autocomplete.List className="p-1">
                    {(name: string) => (
                      <Autocomplete.Item
                        key={name}
                        value={name}
                        className={OPTION_ITEM_CLASS}
                      >
                        <PixelIcon
                          name="play"
                          className="text-primary invisible absolute left-1.5 size-4 group-data-highlighted/option:visible"
                        />
                        {name}
                      </Autocomplete.Item>
                    )}
                  </Autocomplete.List>
                </Autocomplete.Popup>
              </Autocomplete.Positioner>
            </Autocomplete.Portal>
          </Autocomplete.Root>
        )}
      />
      <FieldError errors={[errors.platform]} />
    </Field>
  );
};
