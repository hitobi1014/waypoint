import { useEffect, useState } from 'react';

/** 화면에 나타난 뒤 지난 시간(초) */
const useElapsedSeconds = () => {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    // 1씩 더하지 않고 시각 차이로 계산한다 (백그라운드 탭은 타이머가 느려진다)
    const timer = setInterval(
      () => setSeconds(Math.floor((Date.now() - startedAt) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);

  return seconds;
};

const formatElapsed = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** 잠든 백엔드가 기동하기를 기다리는 동안의 안내 */
export const WakingNotice = () => {
  const seconds = useElapsedSeconds();

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      {/* 매초 바뀌는 시간은 스크린리더가 반복해 읽지 않도록 알림 영역 밖에 둔다 */}
      <div role="status" className="flex flex-col items-center gap-2">
        <p>서버를 깨우는 중입니다...</p>
        <p className="text-muted-foreground break-keep">
          한동안 접속이 없었다면 3분 정도 걸릴 수 있습니다.
        </p>
      </div>
      <p className="text-primary tabular-nums">{formatElapsed(seconds)}</p>
    </div>
  );
};
