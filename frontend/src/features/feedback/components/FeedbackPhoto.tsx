import { useState } from 'react';
import { feedbackPhotoUrl } from '@/features/feedback/api/useFeedback.ts';

/** 사용자가 붙인 화면 사진. 누르면 새 탭에서 원본 크기로 본다 */
export const FeedbackPhoto = ({ id }: { id: number }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <p className="text-muted-foreground bg-px-inset pixel-border p-4">
        사진을 불러오지 못했습니다. 보관 기간이 지났을 수 있습니다.
      </p>
    );
  }
  return (
    <a
      href={feedbackPhotoUrl(id)}
      target="_blank"
      rel="noreferrer"
      className="bg-px-inset pixel-border flex justify-center p-2"
    >
      <img
        src={feedbackPhotoUrl(id)}
        alt="의견에 붙은 사진 (새 탭에서 크게 보기)"
        className="max-h-80 object-contain"
        onError={() => setFailed(true)}
      />
    </a>
  );
};
