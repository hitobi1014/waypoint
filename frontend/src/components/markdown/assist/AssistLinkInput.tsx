import { useState, type KeyboardEvent } from 'react';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { normalizeUrl } from './assistTarget';

interface AssistLinkInputProps {
  onSubmit: (url: string) => void;
  onClose: () => void;
}

/** 서식 버튼 줄 자리에 나오는 링크 주소 입력란 */
export const AssistLinkInput = ({
  onSubmit,
  onClose,
}: AssistLinkInputProps) => {
  const [value, setValue] = useState('');
  const url = normalizeUrl(value);

  const submit = () => {
    if (url) onSubmit(url);
  };
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if (e.key !== 'Enter') return;
    // 폼 안의 입력란이라 막지 않으면 폼이 저장된다
    e.preventDefault();
    e.stopPropagation();
    submit();
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="링크 닫기"
        onClick={onClose}
      >
        <PixelIcon name="close" />
      </Button>
      <Input
        autoFocus
        type="text"
        inputMode="url"
        autoCapitalize="none"
        aria-label="링크 주소"
        placeholder="링크 주소"
        className="min-w-0 flex-1"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <Button type="button" aria-disabled={!url} onClick={submit}>
        적용
      </Button>
    </>
  );
};
