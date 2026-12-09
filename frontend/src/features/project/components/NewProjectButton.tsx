import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button';

export default function NewProjectButton() {
  return (
    <Button nativeButton={false} render={<Link to="/projects/new" />}>
      <PixelIcon name="plus" className="size-4" />
      <p className="font-bold">새 프로젝트</p>
    </Button>
  );
}
