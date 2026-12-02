import type { ReactNode } from 'react';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PIXEL_ICON_NAMES } from '@/components/pixel/pixelIcons.ts';
import { Mascot } from '@/components/pixel/Mascot.tsx';
import type { MascotState } from '@/components/pixel/mascot/sprites.ts';
import { Button } from '@/components/ui/button.tsx';
import { Input } from '@/components/ui/input.tsx';
import { Textarea } from '@/components/ui/textarea.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Progress } from '@/components/ui/progress.tsx';
import { TICKET_STATUS_VALUES } from '@/features/ticket/constants/ticketStatus.ts';
import { ticketPriority } from '@/features/ticket/constants/ticketPriority.ts';
import { getProgressColor } from '@/features/project/utils/progressUtils.ts';

export const Section = ({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) => (
  <PixelPanel title={title}>
    {note && <p className="text-muted-foreground mb-4">{note}</p>}
    {children}
  </PixelPanel>
);

const Swatch = ({ className, name }: { className: string; name: string }) => (
  <div className="flex flex-col gap-1">
    <div
      className={`${className} pixel-border pixel-border-strong h-12 w-24`}
    />
    <span className="text-muted-foreground">{name}</span>
  </div>
);

export const ColorSection = () => (
  <Section title="색상 토큰" note="컴포넌트는 hex 대신 이 이름만 쓴다.">
    <div className="flex flex-wrap gap-4">
      <Swatch className="bg-px-deep" name="deep" />
      <Swatch className="bg-px-panel" name="panel" />
      <Swatch className="bg-px-inset" name="inset" />
      <Swatch className="bg-px-line" name="line" />
      <Swatch className="bg-px-line-strong" name="line-strong" />
      <Swatch className="bg-px-mint" name="mint" />
      <Swatch className="bg-px-mint-hi" name="mint-hi" />
      <Swatch className="bg-px-mint-lo" name="mint-lo" />
    </div>
    <div className="mt-4 flex flex-wrap gap-4">
      <Swatch className="bg-tone-neutral-solid" name="neutral" />
      <Swatch className="bg-tone-navy-solid" name="navy" />
      <Swatch className="bg-tone-khaki-solid" name="khaki" />
      <Swatch className="bg-tone-slate-solid" name="slate" />
      <Swatch className="bg-tone-olive-solid" name="olive" />
      <Swatch className="bg-tone-amber-solid" name="amber" />
      <Swatch className="bg-tone-danger-solid" name="danger" />
    </div>
  </Section>
);

export const TypeSection = () => (
  <Section
    title="타이포"
    note="NeoDGM 원 크기 16px의 정수배(16 / 32 / 48)만 쓴다."
  >
    <p className="text-3xl">48px 대시보드</p>
    <p className="text-xl">32px 프로젝트 목록</p>
    <p className="text-base">16px 본문 — 가나다라마바사 ABC abc 0123456789</p>
    <p className="text-muted-foreground">16px 보조 글자 (text-dim)</p>
    <p className="font-prose mt-2">
      긴 글용 폰트(font-prose): 티켓 설명은 이 폰트로 비교한다.
    </p>
  </Section>
);

export const BorderSection = () => (
  <Section
    title="픽셀 테두리"
    note="box-shadow 4방향. 바깥으로 그려지므로 간격 8px 이상."
  >
    <div className="flex flex-wrap gap-6 p-2">
      {[
        ['pixel-border', 'pixel-border'],
        ['pixel-border pixel-border-strong', 'strong'],
        ['pixel-border pixel-border-mint', 'mint'],
        ['pixel-border pixel-border-thick pixel-border-mint', 'thick 4px'],
        ['pixel-border pixel-drop', 'drop'],
        ['pixel-border pixel-border-mint pixel-glow', 'glow'],
      ].map(([cls, name]) => (
        <div
          key={name}
          className={`${cls} bg-card flex h-16 w-28 items-center justify-center`}
        >
          {name}
        </div>
      ))}
    </div>
  </Section>
);

export const ButtonSection = () => (
  <Section
    title="버튼"
    note="눌림(active): 2px 내려가며 드롭 섀도가 사라진다. Tab 으로 포커스 링을 확인."
  >
    <div className="flex flex-wrap items-center gap-4">
      <Button>강조</Button>
      <Button variant="outline">기본</Button>
      <Button variant="secondary">보조</Button>
      <Button variant="ghost">고스트</Button>
      <Button variant="destructive">위험</Button>
      <Button variant="link">링크</Button>
      <Button disabled>비활성</Button>
      <Button>
        <PixelIcon name="plus" />새 항목
      </Button>
      <Button size="icon" variant="outline" aria-label="더보기">
        <PixelIcon name="more" />
      </Button>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-4">
      <Button size="xs">xs</Button>
      <Button size="sm">sm</Button>
      <Button>default</Button>
      <Button size="lg">lg</Button>
    </div>
  </Section>
);

export const FormSection = () => (
  <Section title="입력">
    <div className="grid max-w-md gap-4">
      <Input placeholder="프로젝트 이름" />
      <Input aria-invalid placeholder="에러 상태" defaultValue="잘못된 값" />
      <Input disabled placeholder="비활성" />
      <Textarea placeholder="설명을 입력하세요" />
    </div>
  </Section>
);

export const BadgeSection = () => (
  <Section
    title="상태 / 우선순위 뱃지"
    note="색 + 아이콘 + 라벨 세트. 색에만 의존하지 않는다."
  >
    <div className="flex flex-wrap gap-4">
      {TICKET_STATUS_VALUES.map((s) => (
        <PixelBadge key={s} status={s} />
      ))}
    </div>
    <div className="mt-4 flex flex-wrap gap-4">
      {ticketPriority.map((p) => (
        <PixelBadge key={p} priority={p} />
      ))}
    </div>
    <div className="mt-4 flex flex-wrap gap-4">
      <Badge>default</Badge>
      <Badge variant="outline">outline</Badge>
      <Badge variant="destructive">destructive</Badge>
    </div>
  </Section>
);

export const BarSection = () => (
  <Section
    title="진행률 바 (PixelBar)"
    note="칸 단위 HP바. 색은 getProgressColor 를 그대로 쓴다."
  >
    <div className="grid max-w-md gap-4">
      {[0, 25, 50, 75, 100].map((v) => (
        <div key={v} className="flex items-center gap-4">
          <span className="w-12">{v}%</span>
          <PixelBar
            value={v}
            label={`진행률 ${v}%`}
            fillClassName={getProgressColor(v)}
          />
        </div>
      ))}
      <Progress value={60} className="w-full" />
    </div>
  </Section>
);

export const PanelSection = () => (
  <div className="grid gap-6 md:grid-cols-2">
    <PixelPanel
      title="스테이터스"
      actions={<span className="text-muted-foreground">전체 12건</span>}
    >
      제목 바가 있는 기본 패널
    </PixelPanel>
    <PixelPanel tone="accent" title="강조 패널">
      4px 민트 테두리 + 글로우
    </PixelPanel>
  </div>
);

export const IconSection = () => (
  <Section title="아이콘 (PixelIcon)" note="pixelarticons 24px 격자.">
    <div className="flex flex-wrap gap-4">
      {PIXEL_ICON_NAMES.map((n) => (
        <div key={n} className="flex w-24 flex-col items-center gap-1">
          <PixelIcon name={n} />
          <span className="text-muted-foreground">{n}</span>
        </div>
      ))}
    </div>
  </Section>
);

const STATES: MascotState[] = ['idle', 'working', 'done', 'empty', 'error'];

export const MascotSection = () => (
  <Section
    title="마스코트 (몽이, 가칭)"
    note="16x16 스프라이트. 데이터는 components/pixel/mascot/sprites.ts."
  >
    <div className="flex flex-wrap items-end gap-8">
      {STATES.map((s) => (
        <div key={s} className="flex flex-col items-center gap-2">
          <Mascot state={s} scale={8} />
          <span>{s}</span>
        </div>
      ))}
    </div>
    <div className="mt-6 flex items-end gap-4">
      {STATES.map((s) => (
        <Mascot key={s} state={s} scale={4} />
      ))}
    </div>
  </Section>
);

export const MotionSection = () => (
  <Section
    title="모션"
    note="OS 설정에서 '동작 줄이기'를 켜면 아래 애니메이션이 멈춘다."
  >
    <ul className="grid gap-2">
      <li className="flex items-center gap-2">
        <span aria-hidden className="text-primary animate-px-blink">
          ▶
        </span>{' '}
        메뉴 커서 (animate-px-blink)
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="bg-primary animate-px-pulse size-4" /> 코어
        맥동 (animate-px-pulse)
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="bg-primary animate-px-bob size-4" /> 둥실
        (animate-px-bob)
      </li>
    </ul>
  </Section>
);

const SAMPLE = `드래그 앤 드롭으로 상태를 변경하면 카드가 잠깐 사라졌다가 다시 나타나는 문제가 있다.

재현 방법
1. 칸반보드에서 Todo 카드를 In Progress 로 이동한다.
2. 낙관적 업데이트 후 서버 응답이 오기 전 카드가 깜빡인다.

확인할 것: onDragEnd 에서 mutate 호출 시 queryKey 가 올바른지, DONE 컬럼 이동 시 position 계산이 맞는지. 숫자 0123456789 와 날짜 2026/12/10 도 읽기 쉬워야 한다.`;

export const BodyFontSection = () => (
  <Section
    title="본문 폰트 비교"
    note="티켓 설명 같은 긴 글을 두 폰트로 비교한다."
  >
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="text-primary mb-2">NeoDGM (픽셀)</p>
        <p className="leading-relaxed whitespace-pre-wrap">{SAMPLE}</p>
      </div>
      <div>
        <p className="text-primary mb-2">font-prose (시스템 고딕)</p>
        <p className="font-prose leading-relaxed whitespace-pre-wrap">
          {SAMPLE}
        </p>
      </div>
    </div>
  </Section>
);
