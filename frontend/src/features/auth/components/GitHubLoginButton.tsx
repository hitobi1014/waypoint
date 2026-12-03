import { Button } from '@/components/ui/button';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';

const GITHUB_LOGIN_URL = '/api/auth/github';

export const GitHubLoginButton = ({ disabled }: { disabled?: boolean }) => (
  <Button
    type="button"
    size="lg"
    className="w-full"
    disabled={disabled}
    // OAuth 는 요청이 아니라 페이지 이동이다 (백엔드가 GitHub 로 302)
    onClick={() => window.location.assign(GITHUB_LOGIN_URL)}
  >
    <PixelIcon name="github" className="size-6" />
    GitHub로 로그인
  </Button>
);
