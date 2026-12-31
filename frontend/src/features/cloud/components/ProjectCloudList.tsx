import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button.tsx';
import { UsageEntry } from '@/features/cloud/components/UsageEntry.tsx';
import type { ProjectCloudProps } from '@/features/cloud/components/ProjectCloudTable.tsx';
import {
  CLOUD_ROLE_LABEL,
  CLOUD_ROLES,
} from '@/features/cloud/constants/cloud.ts';

/** 모바일: 프로젝트마다 등록한 항목만 세로로 */
export const ProjectCloudList = ({
  view,
  onSelect,
  onAdd,
}: ProjectCloudProps) => (
  <div>
    {view.rows.map(({ project, groups }) => {
      const entries = CLOUD_ROLES.flatMap((role) => groups[role] ?? []);
      return (
        <section key={project.id} className="border-px-line border-t-2 py-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="text-primary break-keep">{project.name}</h2>
            <Button
              variant="outline"
              size="sm"
              className="max-md:min-h-11"
              aria-label={`${project.name} 등록`}
              onClick={() => onAdd(project.id)}
            >
              <PixelIcon name="plus" className="size-4" />
              등록
            </Button>
          </div>
          {entries.length === 0 ? (
            <p className="text-muted-foreground">등록한 항목 없음</p>
          ) : (
            <div className="flex flex-col gap-3">
              {entries.map((group) => (
                <div key={group.key} className="flex gap-4">
                  <span className="text-muted-foreground w-16 shrink-0">
                    {CLOUD_ROLE_LABEL[group.role]}
                  </span>
                  <UsageEntry group={group} onClick={onSelect} />
                </div>
              ))}
            </div>
          )}
        </section>
      );
    })}
  </div>
);
