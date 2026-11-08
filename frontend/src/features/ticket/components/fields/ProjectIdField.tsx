import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from '@/components/ui/select';
import { useProjects } from '@/features/project/api/useProjects.ts';

interface ProjectIdFieldProps {
  value?: number | null;
  onValueChange: (value: number) => void;
  disabled?: boolean;
}

export const ProjectIdField = ({
  value,
  onValueChange,
  disabled,
}: ProjectIdFieldProps) => {
  const { data: projects = [] } = useProjects();

  // 선택된 프로젝트 찾기
  const selectedProject = projects.find((p) => p.id === value);
  const displayValue = selectedProject?.name;

  return (
    <Select
      value={value != null ? String(value) : null}
      onValueChange={(v) => v && onValueChange(Number(v))}
      disabled={disabled}
    >
      <SelectTrigger id="ticket-project">
        <SelectValue placeholder="프로젝트 선택">{displayValue}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectGroup>
          {projects.map((project) => (
            <SelectItem key={project.id} value={String(project.id)}>
              {project.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
