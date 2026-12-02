import { ICONS, type PixelIconName } from '@/components/pixel/pixelIcons.ts';
import type { SVGProps } from 'react';
import { cn } from '@/lib/utils.ts';

interface PixelIconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: PixelIconName;
  /** 의미 있는 아이콘이면 읽을 라벨을 준다. 없으면 장식용(aria-hidden) */
  label?: string;
}

export function PixelIcon({
  name,
  label,
  className,
  ...props
}: PixelIconProps) {
  const Icon = ICONS[name];
  return (
    <Icon
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      width={undefined}
      height={undefined}
      className={cn('size-6 shrink-0 [shape-rendering:crispEdges]', className)}
      {...props}
    />
  );
}
