import { Checkbox } from '@/components/ui/checkbox';
import type { Label } from '@/features/label/types';

interface LabelItemProps {
  label: Label;
  checked: boolean;
  onToggle: () => void;
}

export function LabelItem({ label, checked, onToggle }: LabelItemProps) {
  return (
    <div
      className="hover:bg-muted flex items-start gap-2 rounded-md px-2 py-2"
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={onToggle}
        onClick={(e) => e.stopPropagation()}
      />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: label.color }}
          />
          <span className="text-sm font-medium">{label.name}</span>
        </div>
        {label.description && (
          <p className="text-muted-foreground mt-0.5 text-xs">
            {label.description}
          </p>
        )}
      </div>
    </div>
  );
}
