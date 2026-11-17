interface LabelDotBadgeProps {
  name: string;
  color: string;
}

export const LabelDotBadge = ({ color, name }: LabelDotBadgeProps) => {
  return (
    <div className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border px-2">
      <span
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="text-muted-foreground min-w-0 truncate text-xs">
        {name}
      </span>
    </div>
  );
};
