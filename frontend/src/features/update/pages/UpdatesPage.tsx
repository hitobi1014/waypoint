import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { ReleaseNoteCard } from '@/features/update/components/ReleaseNoteCard.tsx';
import { UpdateStatusPanel } from '@/features/update/components/UpdateStatusPanel.tsx';
import { RELEASE_NOTES } from '@/features/update/constants/releaseNotes.ts';

const UpdatesPage = () => (
  <div className="flex max-w-3xl flex-col gap-4 p-4 md:gap-6 md:p-8">
    <Link
      to="/my"
      className="text-muted-foreground flex min-h-11 items-center gap-2 self-start"
    >
      <PixelIcon name="arrow-left" className="size-4" />
      <span className="md:hidden">MY</span>
      <span className="max-md:hidden">내 캐릭터</span>
    </Link>
    <h1 className="text-xl">업데이트 소식</h1>
    <UpdateStatusPanel />
    {RELEASE_NOTES.map((note) => (
      <ReleaseNoteCard key={note.version} note={note} />
    ))}
  </div>
);

export default UpdatesPage;
