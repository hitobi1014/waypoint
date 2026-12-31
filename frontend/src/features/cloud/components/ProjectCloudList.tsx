import { UsageEntry } from '@/features/cloud/components/UsageEntry.tsx';
import type { ProjectCloudProps } from '@/features/cloud/components/ProjectCloudTable.tsx';
import { CLOUD_ROLE_LABEL } from '@/features/cloud/constants/cloud.ts';

/** 모바일: 프로젝트마다 등록한 항목만 세로로 */
export const ProjectCloudList = ({
  view,
  onSelect,
  onAdd,
}: ProjectCloudProps) => (
  <div>
    {view.rows.map(({ project, groups }) => {
      const entries = view.roles.flatMap((role) => groups[role] ?? []);
      return (
        <section key={project.id} className="border-px-line border-t-2 py-4">
          <h2 className="text-primary mb-3 break-keep">{project.name}</h2>
          {entries.length === 0 ? (
            <button
              type="button"
              className="text-muted-foreground min-h-11"
              onClick={() => onAdd(project.id)}
            >
              등록한 항목 없음
            </button>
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
