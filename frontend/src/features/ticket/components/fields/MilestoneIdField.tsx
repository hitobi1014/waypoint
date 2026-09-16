import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from '@/components/ui/select';

interface MilestoneIdFieldProps {
  value?: string | null;
  onValueChange: (value: string | null) => void;
}

export const MilestoneIdField = ({
  value,
  onValueChange,
}: MilestoneIdFieldProps) => {
  // TODO 프로젝트 선택시 마일스톤 가져오기
  const milestones = [
    { label: 'Milestone 1', value: 'milestone-1' },
    { label: 'Milestone 2', value: 'milestone-2' },
    { label: 'Milestone 3', value: 'milestone-3' },
  ];

  // 선택된 마일스톤 찾기
  const selectedMilestone = milestones.find((m) => m.value === value);
  const displayValue = selectedMilestone?.label;

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger id="ticket-milestone">
        <SelectValue placeholder="없음">{displayValue}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {milestones.map((milestone) => (
            <SelectItem key={milestone.value} value={milestone.value}>
              {milestone.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
