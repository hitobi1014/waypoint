import * as React from 'react';
import { Input as InputPrimitive } from '@base-ui/react/input';
import { cn } from 'cn';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        'bg-px-inset pixel-border pixel-border-strong file:text-foreground placeholder:text-muted-foreground disabled:bg-px-inset h-10 w-full min-w-0 border-0 px-3 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:[--pxb-color:var(--px-mint)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:[--pxb-color:var(--destructive)] max-md:h-11',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
