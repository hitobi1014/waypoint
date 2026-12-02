import * as React from 'react';
import { cn } from 'cn';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'bg-px-inset pixel-border pixel-border-strong placeholder:text-muted-foreground disabled:bg-px-inset flex field-sizing-content min-h-16 w-full border-0 px-3 py-2 text-base transition-colors outline-none focus-visible:[--pxb-color:var(--px-mint)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:[--pxb-color:var(--destructive)]',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
