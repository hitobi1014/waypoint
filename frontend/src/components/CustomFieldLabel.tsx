// components/common/CustomFieldLabel.tsx (또는 프로젝트 컨벤션에 맞는 위치)
import { FieldLabel } from '@/components/ui/field';
import { cn } from '@/lib/utils';

type FormLabelProps = React.ComponentProps<typeof FieldLabel> & {
  required?: boolean;
};

export function CustomFieldLabel({
  children,
  required,
  className,
  ...props
}: FormLabelProps) {
  return (
    <FieldLabel className={cn(className)} {...props}>
      {children}
      {required && <span className="text-destructive ml-0.5">*</span>}
    </FieldLabel>
  );
}
