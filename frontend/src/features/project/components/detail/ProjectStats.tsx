import {
  StatCard,

} from '@/features/project/components/StatCard.tsx';
import type { StatCardProps } from '@/features/project/types.ts';

interface ProjectStatsProps {
  stats: StatCardProps[];
}

export default function ProjectStats({ stats }: ProjectStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
      {stats.map((item) => (
        <StatCard
          key={item.label}
          label={item.label}
          value={item.value}
          suffix={item.suffix}
          valueClassName={item.valueClassName}
          icon={item.icon}
          iconClassName={item.iconClassName}
        />
      ))}
    </div>
  );
}
