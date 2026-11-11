import { Card, CardContent } from '@/components/ui/card';
import { SquareArrowOutUpRight } from 'lucide-react';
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
            className="hover:bg-muted flex items-center justify-between gap-2 rounded-md p-2 transition-colors"
          >
            {/* 좌측: GitHub 아이콘 + 저장소 이름 */}
            <div className="flex items-center gap-2">
              <img src={GithubIcon} alt="GitHub" className="h-6 w-6" />
              <span className="text-tone-navy-ink text-sm font-medium">
                {repoName}
              </span>
            </div>
            {/* 우측: 외부 링크 아이콘 */}
            <SquareArrowOutUpRight className="text-muted-foreground h-4 w-4" />
          </a>
        ) : (
          <p className="text-muted-foreground py-2 text-center text-sm">
            연결된 저장소가 없습니다
          </p>
        )}
      </CardContent>
    </Card>
  );
};
