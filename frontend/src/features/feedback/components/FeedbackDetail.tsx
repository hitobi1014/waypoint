import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChoiceChip } from '@/components/pixel/ChoiceChip.tsx';
import { DeleteIconButton } from '@/components/DetailActionButtons.tsx';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast.tsx';
import {
  useDeleteFeedback,
  useUpdateFeedbackStatus,
} from '@/features/feedback/api/useFeedback.ts';
import { ConfirmDialog } from '@/features/feedback/components/ConfirmDialog.tsx';
import { FeedbackBadges } from '@/features/feedback/components/FeedbackBadges.tsx';
import { FeedbackPhoto } from '@/features/feedback/components/FeedbackPhoto.tsx';
import { FeedbackTicketForm } from '@/features/feedback/components/FeedbackTicketForm.tsx';
import {
  FEEDBACK_STATUS_CONFIG,
  FEEDBACK_STATUSES,
} from '@/features/feedback/constants/feedback.ts';
import type { Feedback } from '@/features/feedback/types.ts';
import { showError } from '@/features/feedback/utils/showError.ts';
import { formatDisplayDateTime } from '@/utils/dateUtils.ts';

interface FeedbackDetailProps {
  feedback: Feedback;
  onChange: (feedback: Feedback) => void;
  onDeleted: () => void;
}

export const FeedbackDetail = ({
  feedback,
  onChange,
  onDeleted,
}: FeedbackDetailProps) => {
  const [creatingTicket, setCreatingTicket] = useState(false);
  const updateStatus = useUpdateFeedbackStatus();
  const deleteFeedback = useDeleteFeedback();

  const facts = [
    ['받은 시각', formatDisplayDateTime(feedback.createdAt)],
    ['화면', feedback.screen],
    ['앱 버전', feedback.appVersion],
    ['OS', feedback.osVersion],
    ['기기', feedback.device],
    ['답장 이메일', feedback.replyEmail],
  ].filter(([, value]) => value);

  const handleDelete = () =>
    deleteFeedback.mutate(feedback.id, {
      onSuccess: () => {
        toast.add({ description: `의견 #${feedback.id} 삭제됨` });
        onDeleted();
      },
      onError: (error) => showError(error, '삭제하지 못했습니다'),
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <FeedbackBadges feedback={feedback} />
      </div>
      <p className="font-prose break-words whitespace-pre-wrap">
        {feedback.content}
      </p>
      {/* 티켓 제목을 적을 때는 버튼까지 한눈에 보이도록 줄인다 */}
      {feedback.hasPhoto && !creatingTicket && (
        <FeedbackPhoto id={feedback.id} />
      )}
      <dl className="border-px-line grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t-2 border-dashed pt-4">
        {facts.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="break-all">{value}</dd>
          </div>
        ))}
      </dl>
      <div
        role="group"
        aria-label="처리 상태"
        className={creatingTicket ? 'hidden' : 'flex gap-3'}
      >
        {FEEDBACK_STATUSES.map((status) => (
          <ChoiceChip
            key={status}
            className="flex-1"
            selected={feedback.status === status}
            disabled={updateStatus.isPending}
            onClick={() =>
              updateStatus.mutate(
                { id: feedback.id, status },
                {
                  onSuccess: onChange,
                  onError: (error) => showError(error, '바꾸지 못했습니다'),
                },
              )
            }
          >
            {FEEDBACK_STATUS_CONFIG[status].label}
          </ChoiceChip>
        ))}
      </div>
      {creatingTicket ? (
        <FeedbackTicketForm
          feedback={feedback}
          onCreated={(updated) => {
            setCreatingTicket(false);
            onChange(updated);
          }}
          onCancel={() => setCreatingTicket(false)}
        />
      ) : (
        <div className="flex items-center justify-between gap-3">
          <ConfirmDialog
            trigger={<DeleteIconButton type="button" aria-label="의견 삭제" />}
            title="의견을 삭제하시겠습니까?"
            description="사진도 함께 지우며 되살릴 수 없습니다. 만든 티켓은 남습니다."
            confirmLabel="삭제"
            disabled={deleteFeedback.isPending}
            onConfirm={handleDelete}
          />
          {feedback.ticketId ? (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to={`/tickets/${feedback.ticketId}`} />}
            >
              티켓 #{feedback.ticketId} 보기
            </Button>
          ) : (
            <Button onClick={() => setCreatingTicket(true)}>
              티켓으로 만들기
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
