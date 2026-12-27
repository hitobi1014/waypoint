import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from '@/components/ui/select';
import { useMilestones } from '@/features/milestone/api/useMilestones.ts';

interface MilestoneIdFieldProps {
  projectId?: number;
  value?: number | null;
  onValueChange: (value: number | null) => void;
  /** 완료(DONE)된 마일스톤을 목록에서 숨긴다. 지금 선택돼 있는 것은 남긴다 */
  hideDone?: boolean;
}

export const MilestoneIdField = ({
  projectId,
  value,
  onValueChange,
  hideDone = false,
}: MilestoneIdFieldProps) => {
  const { data: milestones = [], isLoading } = useMilestones(projectId);

  // 선택된 마일스톤 찾기
  const selectedMilestone = milestones.find((m) => m.id === value);
  const displayValue = selectedMilestone?.title;
  const options = hideDone
    ? milestones.filter((m) => m.status !== 'DONE' || m.id === value)
    : milestones;

  return (
    <Select
      value={value != null ? String(value) : null}
      onValueChange={(v) => onValueChange(v ? Number(v) : null)}
      disabled={isLoading}
    >
      <SelectTrigger id="ticket-milestone">
        <SelectValue
          placeholder={
            isLoading
              ? '마일스톤 로딩 중...'
              : options.length === 0
                ? projectId == null
                  ? '프로젝트를 먼저 선택하세요'
                  : '마일스톤이 없습니다'
                : '선택 안 함'
          }
        >
          {displayValue}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {/* 이미 고른 마일스톤을 해제할 수 있도록 값이 null 인 항목을 둔다 */}
          {options.length > 0 && (
            <SelectItem value={null}>선택 안 함</SelectItem>
          )}
          {options.map((milestone) => (
            <SelectItem key={milestone.id} value={String(milestone.id)}>
              {milestone.title}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
