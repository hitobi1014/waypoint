import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default function NewProjectButton() {
  return (
    <Button>
      <Plus className="h-4 w-4" />
      <p className="font-bold">새 프로젝트</p>
    </Button>
  );
}
