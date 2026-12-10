import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { useDocument } from '@/features/document/api/useDocuments.ts';
import { DocumentForm } from '@/features/document/components/DocumentForm.tsx';
import { parseId } from '@/utils/parseId.ts';

const DocumentEditPage = () => {
  const params = useParams();
  const projectId = parseId(params.projectId);
  const documentId = parseId(params.documentId);
  // 캐시의 옛 version 으로 저장하면 충돌이 나므로 열 때 항상 새로 받는다
  const {
    data: document,
    isFetchedAfterMount,
    refetch,
  } = useDocument(documentId, { refetchOnMount: 'always' });
  // 바꾸면 폼을 새로 만든다 (충돌 뒤 최신 내용 불러오기)
  const [formKey, setFormKey] = useState(0);

  if (documentId != null && !isFetchedAfterMount) {
    return <p className="text-muted-foreground p-4 md:p-8">불러오는 중...</p>;
  }
  if (!document || document.projectId !== projectId) {
    return <PixelState state="error" title="문서를 찾을 수 없습니다." />;
  }

  const handleReload = async () => {
    const result = await refetch();
    if (result.isSuccess) setFormKey((key) => key + 1);
  };

  return (
    <DocumentForm
      key={`${document.id}-${formKey}`}
      projectId={document.projectId}
      target={{ id: document.id, version: document.version }}
      initialValues={{
        title: document.title,
        content: document.content,
        milestoneId: document.milestoneId,
        labelIds: document.labels.map((label) => label.id),
      }}
      backPath={`/projects/${document.projectId}/documents/${document.id}`}
      onReload={handleReload}
    />
  );
};

export default DocumentEditPage;
