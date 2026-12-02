import { Card, CardContent } from '@/components/ui/card';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import GithubIcon from '@/assets/github_black.svg';

interface GithubInfoCardProps {
  repoUrl: string | null;
  repoName: string | null;
}

export const GithubInfoCard = ({ repoUrl, repoName }: GithubInfoCardProps) => {
  return (
    <Card className="mt-4">
      <CardContent className="p-4 py-1">
        {repoUrl && repoName ? (
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:bg-accent flex items-center justify-between gap-2 p-2"
          >
            {/* 좌측: GitHub 아이콘 + 저장소 이름 */}
            <div className="flex items-center gap-2">
              <img src={GithubIcon} alt="GitHub" className="h-6 w-6 invert" />
              <span className="text-tone-navy-ink">{repoName}</span>
            </div>
            {/* 우측: 외부 링크 아이콘 */}
            <PixelIcon
              name="external-link"
              className="text-muted-foreground size-4"
            />
          </a>
        ) : (
          <p className="text-muted-foreground py-2 text-center">
            연결된 저장소가 없습니다
          </p>
        )}
      </CardContent>
    </Card>
  );
};
