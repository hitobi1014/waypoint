import { toast } from '@/components/ui/toast.tsx';

export const showError = (error: unknown, fallback: string) =>
  toast.add({
    type: 'error',
    description: error instanceof Error ? error.message : fallback,
    priority: 'high',
  });
