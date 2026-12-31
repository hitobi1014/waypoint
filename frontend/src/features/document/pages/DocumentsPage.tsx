import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useDocuments } from '@/features/document/api/useDocuments.ts';
import { DocumentList } from '@/features/document/components/DocumentList.tsx';
import { DocumentViewer } from '@/features/document/components/DocumentViewer.tsx';
import { TemplatePicker } from '@/features/document/components/TemplatePicker.tsx';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';
import { parseId } from '@/utils/parseId.ts';

// 프로젝트의 문서 탭. PC 는 목록 + 보기, 모바일은 주소에 따라 둘 중 하나
const DocumentsPage = () => {
  const params = useParams();
  const projectId = parseId(params.projectId)!; // 상위 ProjectLayout 이 확인한다
  const documentId = parseId(params.documentId);
  const isMobile = useIsMobile();
  const [picking, setPicking] = useState(false);
  // 모바일에서 문서를 보고 돌아와도 유지되도록 목록이 아니라 여기에 둔다
  const [query, setQuery] = useState('');
  const [labelId, setLabelId] = useState<number | null>(null);
  const { data: documents, isLoading, isError } = useDocuments(projectId);

  if (isMobile && params.documentId) {
    return (
      <DocumentViewer
        projectId={projectId}
        documentId={documentId ?? 0}
        backLink={
          <Link
            to={`/projects/${projectId}/documents`}
            className="text-muted-foreground flex min-h-11 w-fit items-center gap-2"
          >
            <PixelIcon name="arrow-left" className="size-4" />
            문서
          </Link>
        }
      />
    );
  }

  if (isLoading) return <Skeleton className="h-64" />;
  if (isError || !documents) {
    return <PixelState state="error" title="문서를 불러오지 못했습니다." />;
  }

  // PC 에서 고른 문서가 없으면 첫 문서를 연다. 주소를 바꿔 두어야 고정 순서가 바뀌어도 그대로다
  if (!isMobile && !params.documentId && documents.length > 0) {
    return (
      <Navigate
        to={`/projects/${projectId}/documents/${documents[0].id}`}
        replace
      />
    );
  }

  return (
    <>
      {documents.length === 0 ? (
        <PixelState
          state="empty"
          title="아직 문서가 없습니다."
          description="기획, 방향성, 회고, 메모를 남겨 보세요."
          action={<Button onClick={() => setPicking(true)}>새 문서</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <DocumentList
            documents={documents}
            selectedId={documentId}
            query={query}
            onQueryChange={setQuery}
            labelId={labelId}
            onLabelChange={setLabelId}
            onCreate={() => setPicking(true)}
          />
          {!isMobile && (
            <DocumentViewer
              projectId={projectId}
              documentId={documentId ?? 0}
            />
          )}
        </div>
      )}
      <TemplatePicker
        projectId={projectId}
        open={picking}
        onOpenChange={setPicking}
      />
    </>
  );
};

export default DocumentsPage;
