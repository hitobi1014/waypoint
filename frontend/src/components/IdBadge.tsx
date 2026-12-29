import { Badge } from '@/components/ui/badge.tsx';

const ID_BADGE_CONFIG = {
  project: { prefix: 'P', name: '프로젝트' },
  ticket: { prefix: '#', name: '티켓' },
} as const;

interface IdBadgeProps {
  type: keyof typeof ID_BADGE_CONFIG;
  id: number;
}

// 프로젝트 ID(P1), 티켓 ID(#98) 뱃지. 제목보다 눈에 띄지 않도록 흐린 색으로 작게 표시한다.
export const IdBadge = ({ type, id }: IdBadgeProps) => {
  const { prefix, name } = ID_BADGE_CONFIG[type];

  return (
    <Badge
      variant="outline"
      className="text-muted-foreground h-5 px-1.5 py-0"
      title={`${name} ID ${id}`}
    >
      {prefix}
      {id}
    </Badge>
  );
};
