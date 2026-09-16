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
  value: string | null;
  onValueChange: (value: string | null) => void;
}

export const ProjectIdField = ({
  value,
  onValueChange,
}: ProjectIdFieldProps) => {
  const { data: projects = [] } = useProjects();

  const projectItems = projects.map((project) => ({
    label: project.name,
    value: project.id,
  }));

  return (
    <Select items={projectItems} value={value} onValueChange={onValueChange}>
      <SelectTrigger id="ticket-project">
        <SelectValue placeholder="프로젝트 선택" />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectGroup>
          {projectItems.map((project) => (
            <SelectItem key={project.value} value={project.value}>
              {project.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
