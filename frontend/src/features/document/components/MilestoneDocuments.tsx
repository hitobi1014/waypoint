import { PanelActionLink } from '@/components/pixel/PanelActionLink.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { useDocuments } from '@/features/document/api/useDocuments.ts';
import { DocumentRow } from '@/features/document/components/DocumentRow.tsx';

interface MilestoneDocumentsProps {
  projectId: number;
  milestoneId: number;
}

export const MilestoneDocuments = ({
  projectId,
  milestoneId,
}: MilestoneDocumentsProps) => {
  const {
    data: documents = [],
    isLoading,
    isError,
  } = useDocuments(projectId, milestoneId);

  const renderContent = () => {
    if (isLoading) {
      return <p className="text-muted-foreground p-4">불러오는 중...</p>;
    }
    if (isError || documents.length === 0) {
      return (
        <PixelState
          className="p-4"
          state={isError ? 'error' : 'empty'}
          title={
            isError ? '문서를 불러오지 못했습니다.' : '연결된 문서가 없습니다.'
          }
        />
      );
    }
    return documents.map((document) => (
      <DocumentRow key={document.id} document={document} />
    ));
  };

  return (
    <PixelPanel
      title={`연결된 문서 (${documents.length})`}
      actions={
        <PanelActionLink
          to={`/projects/${projectId}/documents/new?template=retro&milestoneId=${milestoneId}`}
        >
          회고 쓰기
        </PanelActionLink>
      }
      bodyClassName="p-0"
    >
      {renderContent()}
    </PixelPanel>
  );
};
