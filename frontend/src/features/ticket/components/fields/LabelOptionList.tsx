import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { LabelOption } from '@/features/ticket/components/fields/LabelOption.tsx';
import { isChoseongQuery, matchesKoreanSearch } from '@/lib/searchUtils.ts';
import type { Label } from '@/features/label/types';

interface LabelOptionListProps {
  options: Label[];
  value: number[];
  search: string;
  onSearchChange: (search: string) => void;
  onToggle: (id: number) => void;
  onCreate: (name: string) => void;
}

const EmptyMessage = ({ children }: { children: string }) => (
  <p className="text-muted-foreground px-2 py-4 text-center">{children}</p>
);

// 검색창 + 라벨 목록. 필터링은 직접 하므로(한글 초성 검색) cmdk 자체 필터는 끈다
// cmdk가 검색어가 바뀔 때마다 첫 항목을 활성화하므로, 결과가 없을 땐 "생성"이 자동으로 활성된다
export const LabelOptionList = ({
  options,
  value,
  search,
  onSearchChange,
  onToggle,
  onCreate,
}: LabelOptionListProps) => {
  const keyword = search.trim();
  const isSearching = keyword !== '';
  const selected = options.filter((option) => value.includes(option.id));
  // 검색 중에는 선택 여부와 상관없이 검색에 맞는 라벨만, 아니면 선택되지 않은 라벨만
  const visible = isSearching
    ? options.filter((option) => matchesKoreanSearch(option.name, keyword))
    : options.filter((option) => !value.includes(option.id));
  // 초성만 입력한 검색어(ㅌㅅㅌ)는 이름으로 쓸 일이 거의 없어 생성을 제안하지 않는다
  const canCreate =
    isSearching && visible.length === 0 && !isChoseongQuery(keyword);

  const renderOptions = (labels: Label[]) =>
    labels.map((label) => (
      <LabelOption
        key={label.id}
        label={label}
        checked={value.includes(label.id)}
        onToggle={() => onToggle(label.id)}
      />
    ));

  return (
    <Command shouldFilter={false} className="min-h-0">
      <CommandInput
        autoFocus
        placeholder="Filter labels"
        aria-label="라벨 검색"
        value={search}
        onValueChange={onSearchChange}
      />
      {/* 검색 결과 수와 무관하게 높이를 거의 일정하게 유지: 높이가 변하면 팝오버가 위/아래로 뒤집힌다.
          모바일은 뒤집지 않는 대신 키보드 위 공간에 맞춰 줄어들 수 있어야 한다 */}
      <CommandList className="max-h-[220px] min-h-[200px] max-md:h-[220px] max-md:min-h-0">
        {isSearching ? (
          // 검색 중: 헤더 없이 결과(또는 생성 항목)만
          visible.length > 0 ? (
            <CommandGroup>{renderOptions(visible)}</CommandGroup>
          ) : canCreate ? (
            <CommandGroup>
              <CommandItem
                value="create-label"
                onSelect={() => onCreate(keyword)}
              >
                <PixelIcon name="plus" className="size-4" />
                <span className="truncate">'{keyword}' 라벨 생성</span>
              </CommandItem>
            </CommandGroup>
          ) : (
            <EmptyMessage>검색 결과가 없습니다</EmptyMessage>
          )
        ) : (
          <>
            {selected.length > 0 && (
              <>
                <CommandGroup heading="Selected">
                  {renderOptions(selected)}
                </CommandGroup>
                <CommandSeparator className="my-1" />
              </>
            )}
            {visible.length > 0 ? (
              <CommandGroup heading="Labels">
                {renderOptions(visible)}
              </CommandGroup>
            ) : (
              <EmptyMessage>라벨이 없습니다</EmptyMessage>
            )}
          </>
        )}
      </CommandList>
    </Command>
  );
};
