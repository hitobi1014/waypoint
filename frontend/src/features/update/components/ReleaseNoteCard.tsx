import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import type {
  ReleaseChangeType,
  ReleaseNote,
} from '@/features/update/constants/releaseNotes.ts';

const CHANGE_TYPES: Record<
  ReleaseChangeType,
  { label: string; badgeClassName: string }
> = {
  added: { label: '추가', badgeClassName: 'bg-tone-olive text-tone-olive-ink' },
  improved: {
    label: '개선',
    badgeClassName: 'bg-tone-navy text-tone-navy-ink',
  },
  fixed: { label: '수정', badgeClassName: 'bg-tone-amber text-tone-amber-ink' },
};

export const ReleaseNoteCard = ({ note }: { note: ReleaseNote }) => (
  <PixelPanel
    title={note.version}
    actions={
      <time dateTime={note.date} className="text-muted-foreground">
        {note.date.replaceAll('-', '.')}
      </time>
    }
  >
    <ul className="flex flex-col gap-3">
      {note.changes.map(({ type, text }) => (
        <li key={text} className="flex items-start gap-3">
          <Badge className={CHANGE_TYPES[type].badgeClassName}>
            {CHANGE_TYPES[type].label}
          </Badge>
          <p className="min-w-0 flex-1 break-keep">{text}</p>
        </li>
      ))}
    </ul>
  </PixelPanel>
);
