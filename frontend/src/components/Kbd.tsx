/** 키 하나 (단축키 안내용) */
export const Kbd = ({ children }: { children: string }) => (
  <kbd className="bg-px-inset pixel-border text-muted-foreground inline-flex h-7 min-w-7 items-center justify-center px-1.5">
    {children}
  </kbd>
);
