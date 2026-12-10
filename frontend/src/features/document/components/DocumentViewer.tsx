import { Link, useNavigate } from 'react-router-dom';
import { EditLinkButton } from '@/components/DetailActionButtons.tsx';
import { MarkdownView } from '@/components/markdown/MarkdownView.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { toast } from '@/components/ui/toast.tsx';
import {
  useDocument,
  useToggleDocumentPin,
} from '@/features/document/api/useDocuments.ts';
import { DeleteDocumentDialog } from '@/features/document/components/DeleteDocumentDialog.tsx';
import { LabelBadge } from '@/features/label/components/LabelBadge.tsx';
import { formatDisplayDateTime } from '@/utils/dateUtils.ts';

interface DocumentViewerProps {
  projectId: number;
  documentId: number;
}

export const DocumentViewer = ({
  projectId,
  documentId,
}: DocumentViewerProps) => {
  const navigate = useNavigate();
  const { data: document, isLoading } = useDocument(documentId);
  const togglePin = useToggleDocumentPin();

  if (isLoading) return <Skeleton className="h-64" />;
  // 주소의 프로젝트와 다른 프로젝트의 문서는 보여주지 않는다
  if (!document || document.projectId !== projectId) {
    return <PixelState state="error" title="문서를 찾을 수 없습니다." />;
  }

  const handleTogglePin = () =>
    togglePin.mutate(
      { id: document.id, pinned: !document.pinnedAt },
      {
        onError: (error) =>
          toast.add({
            type: 'error',
            description: error.message,
            priority: 'high',
          }),
      },
    );

  return (
    <PixelPanel
      title={<span className="break-all">{document.title}</span>}
      className="min-w-0"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            aria-pressed={!!document.pinnedAt}
            disabled={togglePin.isPending}
            onClick={handleTogglePin}
          >
            {document.pinnedAt ? '고정 해제' : '고정'}
          </Button>
          <EditLinkButton
            to={`/projects/${projectId}/documents/${document.id}/edit`}
          />
          <DeleteDocumentDialog
            document={document}
            onDeleted={() =>
              navigate(`/projects/${projectId}/documents`, { replace: true })
            }
          />
        </div>
        <div className="text-muted-foreground flex flex-wrap items-center gap-2">
          {document.labels.map((label) => (
            <LabelBadge key={label.id} name={label.name} color={label.color} />
          ))}
          {document.milestoneId && (
            <span>
              마일스톤:{' '}
              <Link
                to={`/projects/${projectId}/milestones/${document.milestoneId}`}
                className="text-primary hover:underline"
              >
                {document.milestoneTitle}
              </Link>
            </span>
          )}
          <span>{formatDisplayDateTime(document.updatedAt)} 수정</span>
        </div>
        {document.content.trim() ? (
          <MarkdownView>{document.content}</MarkdownView>
        ) : (
          <p className="text-muted-foreground">내용이 없습니다.</p>
        )}
      </div>
    </PixelPanel>
  );
};
