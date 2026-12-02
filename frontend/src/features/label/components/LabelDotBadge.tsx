interface LabelDotBadgeProps {
  name: string;
  color: string;
}

export const LabelDotBadge = ({ color, name }: LabelDotBadgeProps) => {
  return (
    <div className="inline-flex max-w-full min-w-0 items-center gap-1.5 border-2 px-2 leading-5">
      <span className="size-2 shrink-0" style={{ backgroundColor: color }} />
      <span className="text-muted-foreground min-w-0 truncate">{name}</span>
    </div>
  );
};
