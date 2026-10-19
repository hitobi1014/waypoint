import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  MILESTONE_STATUS_CONFIG,
  MILESTONE_STATUS_VALUES,
  type MilestoneStatus,
} from '@/features/milestone/constants/milestoneStatus.ts';

interface MilestoneStatusFieldProps {
  value: MilestoneStatus;
  onValueChange: (value: MilestoneStatus) => void;
}

export const MilestoneStatusField = ({
  value,
  onValueChange,
}: MilestoneStatusFieldProps) => {
  return (
    <Select
      value={value}
      onValueChange={(v) => v && onValueChange(v as MilestoneStatus)}
    >
      <SelectTrigger id="milestone-status" className="w-full">
        <SelectValue>{MILESTONE_STATUS_CONFIG[value].label}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {MILESTONE_STATUS_VALUES.map((status) => (
          <SelectItem key={status} value={status}>
            {MILESTONE_STATUS_CONFIG[status].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
