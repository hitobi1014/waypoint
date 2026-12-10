import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Button } from '@/components/ui/button';
import { TECH_CATEGORY_LABEL } from '@/features/techStack/constants/techCategory.ts';
import type { TechStack } from '@/features/techStack/types.ts';
import type { TechStackGroup } from '@/features/techStack/utils/groupByCategory.ts';

interface TechStackCategoryPanelProps {
  group: TechStackGroup;
  onAdd: () => void;
  onEdit: (target: TechStack) => void;
}

export const TechStackCategoryPanel = ({
  group,
  onAdd,
  onEdit,
}: TechStackCategoryPanelProps) => {
  const label = TECH_CATEGORY_LABEL[group.category];

  return (
    <PixelPanel
      title={`${label} ${group.items.length}`}
      actions={
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`${label}에 추가`}
          onClick={onAdd}
        >
          <PixelIcon name="plus" />
        </Button>
      }
      bodyClassName="p-0"
    >
      <ul>
        {group.items.map((stack) => (
          <li
            key={stack.id}
            className="border-px-line border-b-2 border-dashed last:border-b-0"
          >
            <button
              type="button"
              onClick={() => onEdit(stack)}
              className="hover:bg-px-inset flex min-h-13 w-full flex-col justify-center gap-1 px-4 py-2 text-left"
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="break-all">{stack.name}</span>
                {stack.version && (
                  <span className="bg-px-inset pixel-border text-muted-foreground px-2 break-all">
                    {stack.version}
                  </span>
                )}
              </span>
              {stack.description && (
                <span className="text-muted-foreground break-all">
                  {stack.description}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </PixelPanel>
  );
};
