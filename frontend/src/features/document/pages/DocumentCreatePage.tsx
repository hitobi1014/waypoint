import { useParams, useSearchParams } from 'react-router-dom';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { DocumentForm } from '@/features/document/components/DocumentForm.tsx';
import { findTemplate } from '@/features/document/constants/templates.ts';
import { parseId } from '@/utils/parseId.ts';

const DocumentCreatePage = () => {
  const projectId = parseId(useParams().projectId);
  const [searchParams] = useSearchParams();

  if (projectId == null) {
    return <PixelState state="error" title="잘못된 주소입니다." />;
  }

  const milestoneId = parseId(searchParams.get('milestoneId') ?? undefined);

  return (
    <DocumentForm
      projectId={projectId}
      initialValues={{
        title: '',
        content: findTemplate(searchParams.get('template')).content,
        milestoneId: milestoneId ?? null,
        labelIds: [],
      }}
      backPath={
        milestoneId
          ? `/projects/${projectId}/milestones/${milestoneId}`
          : `/projects/${projectId}/documents`
      }
    />
  );
};

export default DocumentCreatePage;
