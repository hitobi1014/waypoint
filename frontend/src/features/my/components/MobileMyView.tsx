import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { useInstallPrompt } from '@/components/pwa/installPrompt.ts';
import { InstallAppButton } from '@/components/pwa/InstallAppButton.tsx';
import { Button } from '@/components/ui/button';
import { useLogout, useMe } from '@/features/auth/api/useAuth.ts';
import { MyMenuGroup } from '@/features/my/components/MyMenuGroup.tsx';
import { MyMenuLink } from '@/features/my/components/MyMenuLink.tsx';
import { CharacterPanel } from '@/features/player/components/CharacterPanel.tsx';
import { EquipmentPanel } from '@/features/player/components/EquipmentPanel.tsx';
import { EffectsToggle } from '@/features/player/components/EffectsToggle.tsx';
import { PlayerStatusBar } from '@/features/player/components/PlayerStatusBar.tsx';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';

/** 모바일: 캐릭터 + 메뉴 */
export const MobileMyView = () => {
  const { data: user } = useMe();
  const logout = useLogout();
  const { canInstall } = useInstallPrompt();
  const { data: stats } = usePlayerStats();

  return (
    <div className="flex flex-col gap-4 p-4">
      <h1 className="text-xl">MY</h1>

      <CharacterPanel />
      <PlayerStatusBar />
      <EquipmentPanel />

      <MyMenuGroup title="기록">
        <MyMenuLink to="/quests" icon="flag" label="주간 퀘스트" />
        <MyMenuLink
          to="/achievements"
          icon="book"
          label={
            stats
              ? `업적 도감 ${stats.achievementEarned}/${stats.achievementTotal}`
              : '업적 도감'
          }
        />
        <MyMenuLink to="/my/activity" icon="clock" label="활동 기록" />
      </MyMenuGroup>

      <MyMenuGroup title="관리">
        <MyMenuLink to="/cloud" icon="cloud" label="클라우드" />
        <MyMenuLink to="/labels" icon="tag" label="라벨" />
      </MyMenuGroup>

      <MyMenuGroup title="앱">
        <MyMenuLink to="/my/updates" icon="download" label="업데이트 소식" />
        <EffectsToggle className="min-h-14 px-4" />
        <InstallAppButton className="min-h-14 w-full px-4" />
        {/* 버튼이 안 보이는 이유를 알 수 있게 안내한다 */}
        {!canInstall && (
          <p className="text-muted-foreground px-4 py-3">
            이미 설치했거나, 설치할 수 없는 환경입니다.
          </p>
        )}
      </MyMenuGroup>

      <MyMenuGroup title="계정">
        <p className="truncate px-4 py-3">
          {user?.name ?? user?.username ?? '내 계정'}
        </p>
        {logout.isError && (
          <p role="alert" className="text-destructive px-4 py-2">
            로그아웃하지 못했습니다.
          </p>
        )}
        <Button
          variant="ghost"
          className="text-destructive min-h-14 justify-start px-4"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          <PixelIcon name="logout" className="size-6" />
          로그아웃
        </Button>
      </MyMenuGroup>
    </div>
  );
};
