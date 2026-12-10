import { Button } from '@/components/ui/button';
import type { DocumentDraft } from '@/features/document/utils/draftStorage.ts';
import { formatDisplayDateTime } from '@/utils/dateUtils.ts';

interface DraftBannerProps {
  draft: DocumentDraft;
  /** 임시 저장을 시작한 뒤에 서버 문서가 바뀌었는지 */
  outdated: boolean;
  onRestore: () => void;
  onDiscard: () => void;
}

export const DraftBanner = ({
  draft,
  outdated,
  onRestore,
  onDiscard,
}: DraftBannerProps) => (
  <div
    role="status"
    className="pixel-border pixel-border-mint bg-px-inset flex flex-wrap items-center justify-between gap-3 px-3 py-2"
  >
    <div>
      <p>
        저장하지 않은 내용이 있어요 ({formatDisplayDateTime(draft.savedAt)})
      </p>
      {outdated && (
        <p className="text-destructive">
          그 뒤에 다른 곳에서 수정된 문서입니다. 이어 써서 저장하면 그 수정
          내용을 덮어씁니다.
        </p>
      )}
      <p className="text-muted-foreground">
        이어 쓸지 버릴지 고르면 편집할 수 있습니다.
      </p>
    </div>
    <div className="flex gap-2">
      <Button type="button" onClick={onRestore}>
        이어서 쓰기
      </Button>
      <Button type="button" variant="outline" onClick={onDiscard}>
        버리기
      </Button>
    </div>
  </div>
);
