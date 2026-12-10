import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils.ts';
import {
  SPRITES,
  SPRITE_SIZE,
  type MascotState,
  type SpriteRows,
} from '@/components/pixel/mascot/sprites.ts';
import {
  applyStage,
  getStageOverflowRight,
  hasAura,
  type MascotStage,
} from '@/components/pixel/mascot/stages.ts';
import {
  type Equipment,
  getItemOverflowLeft,
} from '@/components/pixel/mascot/items.ts';

// 스프라이트 글자 -> 색 토큰 (코어 색은 상태별로 --mascot-core* 로 덮어쓴다)
const FILL: Record<string, string> = {
  o: 'var(--px-mascot-outline)',
  b: 'var(--px-mascot-body)',
  h: 'var(--px-mascot-body-hi)',
  c: 'var(--mascot-core, var(--px-mint))',
  w: 'var(--mascot-core-hi, var(--px-mascot-core))',
  e: 'var(--px-mascot-eye)',
  s: 'var(--px-mascot-spark)',
  g: 'var(--px-leaf)',
  G: 'var(--px-leaf-lo)',
  y: 'var(--tone-khaki-solid)',
  Y: 'var(--px-gold-lo)',
  r: 'var(--tone-danger-solid)',
  k: 'var(--px-item-dark)',
  m: 'var(--px-item-metal)',
  p: 'var(--tone-slate-solid)',
  v: 'var(--px-slime-violet-core)',
};

const LABEL: Record<MascotState, string> = {
  idle: '마스코트: 대기 중',
  working: '마스코트: 작업 중',
  done: '마스코트: 완료',
  empty: '마스코트: 비어 있음',
  error: '마스코트: 오류',
};

// 한 줄에서 같은 글자가 이어지면 rect 하나로 합친다
function rowsToRects(rows: SpriteRows) {
  const rects: { x: number; y: number; w: number; fill: string }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let end = x;
      while (end + 1 < row.length && row[end + 1] === ch) end += 1;
      if (FILL[ch]) rects.push({ x, y, w: end - x + 1, fill: FILL[ch] });
      x = end + 1;
    }
  });
  return rects;
}

interface MascotProps {
  state?: MascotState;
  /** 진화 단계. 로그인·빈 화면·오류 화면은 기본(1)을 쓴다 */
  stage?: MascotStage;
  /** 착용 아이템. 같은 부위의 진화 장식을 대신한다 */
  equipment?: Equipment;
  /** 정수 배율. 4 = 64px, 8 = 128px (정수배여야 도트가 또렷하다) */
  scale?: number;
  className?: string;
  /** 장식용이면 true (스크린리더가 읽지 않음) */
  decorative?: boolean;
}

export function Mascot({
  state = 'idle',
  stage = 1,
  equipment,
  scale = 4,
  className,
  decorative = false,
}: MascotProps) {
  const layers = applyStage(SPRITES[state].layers, stage, equipment);
  const size = SPRITE_SIZE * scale;
  const style: CSSProperties =
    state === 'error'
      ? ({
          '--mascot-core': 'var(--tone-danger-solid)',
          '--mascot-core-hi': 'var(--tone-danger-ink)',
        } as CSSProperties)
      : state === 'empty'
        ? ({
            '--mascot-core': 'var(--px-mint-lo)',
            '--mascot-core-hi': 'var(--px-mascot-body-hi)',
          } as CSSProperties)
        : {};

  return (
    <svg
      viewBox={`0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : LABEL[state]}
      aria-hidden={decorative ? true : undefined}
      style={{
        ...style,
        marginLeft: getItemOverflowLeft(equipment) * scale,
        marginRight: getStageOverflowRight(stage) * scale,
        filter: hasAura(stage)
          ? 'drop-shadow(0 0 4px var(--tone-khaki-solid))'
          : undefined,
      }}
      className={cn(
        'shrink-0 overflow-visible',
        state === 'idle' && 'animate-px-bob',
        state === 'working' && 'animate-px-pulse',
        className,
      )}
    >
      {layers.map((layer, i) => (
        <g
          key={i}
          style={layer.style}
          className={cn(
            'origin-center [transform-box:fill-box]',
            layer.animation,
          )}
        >
          {/* 위치는 rect 좌표에 더한다: <g> 의 transform 은 애니메이션이 덮어쓴다 */}
          {rowsToRects(layer.rows).map((r, j) => (
            <rect
              key={j}
              x={r.x + (layer.x ?? 0)}
              y={r.y + (layer.y ?? 0)}
              width={r.w}
              height={1}
              fill={r.fill}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
