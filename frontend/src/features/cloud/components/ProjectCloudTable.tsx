import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import { UsageEntry } from '@/features/cloud/components/UsageEntry.tsx';
import {
  CLOUD_ROLE_LABEL,
  CLOUD_ROLES,
  type CloudRole,
} from '@/features/cloud/constants/cloud.ts';
import type {
  CloudView,
  UsageGroup,
} from '@/features/cloud/utils/cloudView.ts';

export interface ProjectCloudProps {
  view: CloudView;
  onSelect: (group: UsageGroup) => void;
  onAdd: (projectId: number, role?: CloudRole) => void;
}

/** 데스크톱: 행은 프로젝트, 열은 역할 */
export const ProjectCloudTable = ({
  view,
  onSelect,
  onAdd,
}: ProjectCloudProps) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>프로젝트</TableHead>
        {CLOUD_ROLES.map((role) => (
          <TableHead key={role}>{CLOUD_ROLE_LABEL[role]}</TableHead>
        ))}
      </TableRow>
    </TableHeader>
    <TableBody>
      {view.rows.map(({ project, groups }) => (
        <TableRow key={project.id} className="h-18">
          <TableCell className="max-w-56 min-w-32 break-keep whitespace-normal">
            {project.name}
          </TableCell>
          {CLOUD_ROLES.map((role) => (
            <TableCell key={role} className="relative">
              <RoleCell
                groups={groups[role]}
                addLabel={`${project.name} ${CLOUD_ROLE_LABEL[role]} 등록`}
                onSelect={onSelect}
                onAdd={() => onAdd(project.id, role)}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

interface RoleCellProps {
  groups: UsageGroup[] | undefined;
  addLabel: string;
  onSelect: (group: UsageGroup) => void;
  onAdd: () => void;
}

/** 비어 있으면 칸 전체가 등록 버튼이고, 항목이 있으면 옆의 + 로 더 등록한다 */
const RoleCell = ({ groups, addLabel, onSelect, onAdd }: RoleCellProps) =>
  groups ? (
    <div className="flex items-start">
      <div className="flex min-w-0 flex-col gap-3">
        {groups.map((group) => (
          <UsageEntry key={group.key} group={group} onClick={onSelect} />
        ))}
      </div>
      <button
        type="button"
        aria-label={addLabel}
        title="하나 더 등록"
        className="text-muted-foreground/60 hover:bg-primary/10 hover:text-primary focus-visible:text-primary focus-visible:outline-ring -my-1 -mr-4 flex size-9 shrink-0 cursor-pointer items-center justify-center focus-visible:outline-2"
        onClick={onAdd}
      >
        <PixelIcon name="plus" className="size-4" />
      </button>
    </div>
  ) : (
    <button
      type="button"
      aria-label={addLabel}
      className="group/add text-muted-foreground/60 hover:bg-primary/10 hover:text-primary focus-visible:text-primary focus-visible:outline-ring absolute inset-1 flex cursor-pointer items-center gap-2 px-3 focus-visible:outline-2"
      onClick={onAdd}
    >
      <PixelIcon name="plus" className="size-4" />
      <span className="opacity-0 group-hover/add:opacity-100 group-focus-visible/add:opacity-100">
        등록
      </span>
    </button>
  );
