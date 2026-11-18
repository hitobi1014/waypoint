import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from '@/components/ui/toast.tsx';
import { LabelFormDialog } from '@/features/label/components/LabelFormDialog.tsx';
import { LabelRow } from '@/features/label/components/LabelRow.tsx';
import { useDeleteLabel, useLabels } from '@/features/label/api/useLabels.ts';
import type { Label } from '@/features/label/types.ts';
import { matchesKoreanSearch } from '@/features/ticket/utils/searchUtils.ts';

type ModalState = { mode: 'create' } | { mode: 'edit'; label: Label } | null;

export const LabelsPage = () => {
  const { data: labels = [], isLoading, isError } = useLabels();
  const deleteLabel = useDeleteLabel();
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState<ModalState>(null);

  const filteredLabels = useMemo(
    () => labels.filter((label) => matchesKoreanSearch(label.name, query)),
    [labels, query],
  );

  const handleDelete = async (label: Label) => {
    try {
      await deleteLabel.mutateAsync(label.id);
      // TODO API 연동 후 서버 응답 기준으로 성공 처리 (현재는 mutation이 껍데기라 삭제되지 않음)
      toast.add({ type: 'success', description: '🗑️ 라벨 삭제 성공' });
    } catch (error: unknown) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : '라벨 삭제에 실패했습니다',
        priority: 'high',
      });
    }
  };

  const renderBody = () => {
    if (isLoading) return <EmptyBox>불러오는 중...</EmptyBox>;
    if (isError) return <EmptyBox>라벨을 불러오지 못했습니다.</EmptyBox>;
    if (labels.length === 0) {
      return (
        <EmptyBox>
          <p className="mb-4">아직 라벨이 없습니다</p>
          <Button onClick={() => setModal({ mode: 'create' })}>
            <Plus />첫 라벨 만들기
          </Button>
        </EmptyBox>
      );
    }
    if (filteredLabels.length === 0) {
      return <EmptyBox>"{query.trim()}"와 일치하는 라벨이 없습니다</EmptyBox>;
    }

    return (
      <div className="bg-card overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-1/4">라벨</TableHead>
              <TableHead>설명</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLabels.map((label) => (
              <LabelRow
                key={label.id}
                label={label}
                onClick={(target) => setModal({ mode: 'edit', label: target })}
                onDelete={handleDelete}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <div className="p-8">
      <header className="mb-6">
        <h1 className="text-foreground text-3xl font-bold">라벨</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          모든 프로젝트에서 공용으로 사용하는 라벨
        </p>
      </header>

      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="relative w-64">
          <Search className="text-muted-foreground absolute top-2.5 left-2 h-4 w-4" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="라벨 검색"
            aria-label="라벨 검색"
            className="pl-8"
          />
        </div>
        <Button onClick={() => setModal({ mode: 'create' })}>
          <Plus />새 라벨
        </Button>
      </div>

      {renderBody()}

      {modal && (
        <LabelFormDialog
          key={modal.mode === 'edit' ? modal.label.id : 'create'}
          mode={modal.mode}
          initialLabel={modal.mode === 'edit' ? modal.label : undefined}
          open
          onOpenChange={(open) => !open && setModal(null)}
        />
      )}
    </div>
  );
};

const EmptyBox = ({ children }: { children: React.ReactNode }) => (
  <div className="text-muted-foreground flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-sm">
    {children}
  </div>
);
