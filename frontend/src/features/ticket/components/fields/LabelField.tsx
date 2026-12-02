import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import type { Label } from '@/features/label/types';
import { LabelFormDialog } from '@/features/label/components/LabelFormDialog.tsx';
import { LABEL_NAME_MAX_LENGTH } from '@/features/label/schemas/labelSchema.ts';
import { LabelOptionList } from '@/features/ticket/components/fields/LabelOptionList.tsx';
import { SelectedLabelBadges } from '@/features/ticket/components/fields/SelectedLabelBadges.tsx';

interface LabelFieldProps {
  options: Label[];
  value: number[];
  onChange: (value: number[]) => void;
}

export const LabelField = ({ value, onChange, options }: LabelFieldProps) => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  // 라벨 생성 모달에 넘길 이름 (null이면 모달 닫힘). 팝오버 밖에서 렌더링해야 팝오버가 닫혀도 유지된다
  const [createName, setCreateName] = useState<string | null>(null);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (newOpen) {
      // 새 탭(라벨 관리)에서 수정한 내용은 이 탭의 캐시에 반영되지 않으므로 열 때마다 새로 받는다
      queryClient.invalidateQueries({ queryKey: ['labels'] });
    } else {
      setSearch(''); // Popover 닫히면 검색어 초기화
    }
  };

  const openCreate = (name: string) => {
    setCreateName(name.slice(0, LABEL_NAME_MAX_LENGTH));
    handleOpenChange(false); // 모달과 팝오버의 포커스가 충돌하지 않도록 팝오버는 닫는다
  };

  const toggle = (id: number) => {
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id],
    );
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            <Button variant="outline" className="w-full justify-start">
              <PixelIcon name="search" className="mr-2 size-4" />
              {value.length > 0 ? `${value.length}개 선택됨` : '라벨 추가'}
            </Button>
          }
        />
        <PopoverContent className="w-80 p-0" align="start" side="bottom">
          <LabelOptionList
            options={options}
            value={value}
            search={search}
            onSearchChange={setSearch}
            onToggle={toggle}
            onCreate={openCreate}
          />

          {/* 목록 밖에 고정: 라벨이 많아도 항상 보인다 */}
          <div className="border-px-line border-t-2 p-1">
            {/* 새 탭으로 열어 작성 중인 폼 입력값이 사라지지 않게 한다 */}
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground w-full justify-start"
              nativeButton={false}
              render={
                <a href="/labels" target="_blank" rel="noopener noreferrer" />
              }
            >
              <PixelIcon name="external-link" className="size-4" />
              라벨 관리
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <SelectedLabelBadges
        labels={options.filter((option) => value.includes(option.id))}
        onRemove={toggle}
      />

      {createName !== null && (
        <LabelFormDialog
          mode="create"
          initialName={createName}
          open
          onOpenChange={(isOpen) => !isOpen && setCreateName(null)}
          // 만든 라벨은 바로 선택한다
          onCreated={(label) => onChange([...value, label.id])}
        />
      )}
    </div>
  );
};
