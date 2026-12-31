import { Controller, useFormContext } from 'react-hook-form';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { ChoiceChip } from '@/components/pixel/ChoiceChip.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button';
import { Field, FieldError } from '@/components/ui/field.tsx';
import { OptionSelect } from '@/features/cloud/components/OptionSelect.tsx';
import {
  CLOUD_ENVIRONMENT_LABEL,
  CLOUD_ENVIRONMENTS,
  CLOUD_ROLE_LABEL,
  CLOUD_ROLES,
} from '@/features/cloud/constants/cloud.ts';
import type { CloudUsageFormValues } from '@/features/cloud/schemas/cloudSchema.ts';
import type { CloudAccount } from '@/features/cloud/types.ts';
import type { ProjectListItem } from '@/features/project/types.ts';

interface UsageTargetFieldsProps {
  accounts: CloudAccount[];
  projects: ProjectListItem[];
  onAddAccount: () => void;
}

/** 어느 프로젝트의 어떤 역할에 어느 계정을 쓰는지 */
export const UsageTargetFields = ({
  accounts,
  projects,
  onAddAccount,
}: UsageTargetFieldsProps) => {
  const { control, formState } = useFormContext<CloudUsageFormValues>();
  const { errors } = formState;

  return (
    <>
      <Field>
        <CustomFieldLabel htmlFor="cloud-usage-project" required>
          프로젝트
        </CustomFieldLabel>
        <Controller
          name="projectId"
          control={control}
          render={({ field }) => (
            <OptionSelect
              id="cloud-usage-project"
              placeholder="프로젝트 선택"
              options={projects.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />
        <FieldError errors={[errors.projectId]} />
      </Field>
      <Field>
        <CustomFieldLabel required>역할</CustomFieldLabel>
        <Controller
          name="role"
          control={control}
          render={({ field }) => (
            <div
              role="group"
              aria-label="역할"
              className="grid grid-cols-3 gap-2"
            >
              {CLOUD_ROLES.map((role) => (
                <ChoiceChip
                  key={role}
                  selected={field.value === role}
                  onClick={() => field.onChange(role)}
                >
                  {CLOUD_ROLE_LABEL[role]}
                </ChoiceChip>
              ))}
            </div>
          )}
        />
        <FieldError errors={[errors.role]} />
      </Field>
      <Field>
        <div className="flex items-center justify-between gap-2">
          <CustomFieldLabel htmlFor="cloud-usage-account" required>
            계정
          </CustomFieldLabel>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddAccount}
          >
            <PixelIcon name="plus" className="size-4" />새 계정
          </Button>
        </div>
        <Controller
          name="accountId"
          control={control}
          render={({ field }) => (
            <OptionSelect
              id="cloud-usage-account"
              placeholder={
                accounts.length > 0 ? '계정 선택' : '새 계정을 추가해주세요'
              }
              options={accounts.map(({ id, platform, login }) => ({
                value: id,
                label: `${platform} · ${login}`,
              }))}
              value={field.value}
              onValueChange={field.onChange}
              disabled={accounts.length === 0}
            />
          )}
        />
        <FieldError errors={[errors.accountId]} />
      </Field>
      <Field>
        <CustomFieldLabel>환경</CustomFieldLabel>
        <Controller
          name="environment"
          control={control}
          render={({ field }) => (
            <div
              role="group"
              aria-label="환경"
              className="grid grid-cols-3 gap-2"
            >
              {CLOUD_ENVIRONMENTS.map((environment) => (
                <ChoiceChip
                  key={environment}
                  selected={field.value === environment}
                  onClick={() => field.onChange(environment)}
                >
                  {CLOUD_ENVIRONMENT_LABEL[environment]}
                </ChoiceChip>
              ))}
            </div>
          )}
        />
      </Field>
    </>
  );
};
