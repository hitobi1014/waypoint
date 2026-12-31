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
        {view.roles.map((role) => (
          <TableHead key={role}>{CLOUD_ROLE_LABEL[role]}</TableHead>
        ))}
      </TableRow>
    </TableHeader>
    <TableBody>
      {view.rows.map(({ project, groups }) => (
        <TableRow key={project.id}>
          <TableCell className="max-w-56 min-w-32 break-keep whitespace-normal">
            {project.name}
          </TableCell>
          {view.roles.map((role) => (
            <TableCell key={role}>
              {groups[role] ? (
                <div className="flex flex-col gap-3">
                  {groups[role].map((group) => (
                    <UsageEntry
                      key={group.key}
                      group={group}
                      onClick={onSelect}
                    />
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  aria-label={`${project.name} ${CLOUD_ROLE_LABEL[role]} 등록`}
                  title="등록"
                  className="text-muted-foreground hover:text-primary -mx-2 px-2 py-1"
                  onClick={() => onAdd(project.id, role)}
                >
                  -
                </button>
              )}
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  </Table>
);
