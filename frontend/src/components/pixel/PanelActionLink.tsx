import type { ComponentProps } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils.ts';

export const PanelActionLink = ({
  className,
  ...props
}: ComponentProps<typeof Link>) => {
  return (
    <Link
      className={cn(
        'hover:text-foreground text-tone-navy-ink cursor-pointer',
        className,
      )}
      {...props}
    />
  );
};
