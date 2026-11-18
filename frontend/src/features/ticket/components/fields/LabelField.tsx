import { useEffect, useRef, useState } from 'react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Search, X } from 'lucide-react';
import type { Label } from '@/features/label/types';
import { matchesKoreanSearch } from '@/features/ticket/utils/searchUtils.ts';

interface LabelFieldProps {
  options: Label[];
  value: number[];
  onChange: (value: number[]) => void;
}

export const LabelField = ({ value, onChange, options }: LabelFieldProps) => {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [open]);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setSearch(''); // Popover 닫히면 검색어 초기화
    }
  };

  const isSearching = search.trim() !== '';
  const selectedLabels = options.filter((option) => value.includes(option.id));

  // 검색 중에는 Selected 섹션을 숨기고, 선택 여부와 상관없이 검색에 맞는 라벨만 한 목록으로 보여준다
  const visibleLabels = isSearching
    ? options.filter((option) => matchesKoreanSearch(option.name, search))
    : options.filter((option) => !value.includes(option.id));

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
              <Search className="mr-2 h-4 w-4" />
              {value.length > 0 ? `${value.length}개 선택됨` : '라벨 추가'}
            </Button>
          }
        />
        <PopoverContent className="w-80 p-0" align="start" side="bottom">
          {/* 검색창 */}
          <div className="p-3 pb-2">
            <div className="relative">
              <Search className="text-muted-foreground absolute top-2.5 left-2 h-4 w-4" />
              <Input
                ref={searchInputRef}
                placeholder="Filter labels"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
                aria-label="라벨 검색"
              />
            </div>
          </div>

          {/* 검색 결과 수와 무관하게 높이를 거의 일정하게 유지: 높이가 변하면 팝오버가 위/아래로 뒤집힌다 */}
          <ScrollArea viewportClassName="max-h-[220px] min-h-[200px]">
            {/* Selected 섹션 */}
            {!isSearching && selectedLabels.length > 0 && (
              <>
                <div className="px-3 py-2">
                  <p className="text-muted-foreground text-xs font-semibold">
                    Selected
                  </p>
                </div>
                <div className="px-2">
                  {selectedLabels.map((label) => (
                    <LabelItem
                      key={label.id}
                      label={label}
                      checked={true}
                      onToggle={() => toggle(label.id)}
                    />
                  ))}
                </div>
                <Separator className="my-2" />
              </>
            )}

            {/* Labels 섹션 */}
            <div className="px-3 py-2">
              <p className="text-muted-foreground text-xs font-semibold">
                Labels
              </p>
            </div>
            <div className="px-2 pb-2">
              {visibleLabels.length > 0 ? (
                visibleLabels.map((label) => (
                  <LabelItem
                    key={label.id}
                    label={label}
                    checked={value.includes(label.id)}
                    onToggle={() => toggle(label.id)}
                  />
                ))
              ) : (
                <p className="text-muted-foreground px-2 py-4 text-center text-sm">
                  {isSearching ? '검색 결과가 없습니다' : '라벨이 없습니다'}
                </p>
              )}
            </div>
          </ScrollArea>
        </PopoverContent>
      </Popover>

      {/* 선택된 라벨 Badge */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedLabels.map((label) => (
            <Badge
              key={label.id}
              variant="outline"
              className="gap-1 rounded-full"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: label.color }}
              />
              {label.name}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => toggle(label.id)}
                className="hover:text-destructive h-4 w-4 p-0 hover:bg-transparent"
                aria-label={`${label.name} 라벨 제거`}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
};

interface LabelItemProps {
  label: Label;
  checked: boolean;
  onToggle: () => void;
}

function LabelItem({ label, checked, onToggle }: LabelItemProps) {
  return (
    <div
      className="hover:bg-muted flex items-start gap-2 rounded-md px-2 py-2"
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={onToggle}
        onClick={(e) => e.stopPropagation()}
      />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: label.color }}
          />
          <span className="text-sm font-medium">{label.name}</span>
        </div>
        {label.description && (
          <p className="text-muted-foreground mt-0.5 text-xs">
            {label.description}
          </p>
        )}
      </div>
    </div>
  );
}
