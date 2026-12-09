import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import type { PixelIconName } from '@/components/pixel/pixelIcons.ts';

interface MyMenuLinkProps {
  to: string;
  icon: PixelIconName;
  label: string;
}

export const MyMenuLink = ({ to, icon, label }: MyMenuLinkProps) => (
  <Link
    to={to}
    className="hover:bg-accent flex min-h-14 items-center gap-3 px-4"
  >
    <PixelIcon name={icon} />
    <span className="flex-1">{label}</span>
    <PixelIcon name="chevron-right" className="text-muted-foreground size-4" />
  </Link>
);
