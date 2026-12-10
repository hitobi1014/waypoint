import {
  rowsToRects,
  SPRITE_SIZE,
  type SpriteRows,
} from '@/components/pixel/mascot/sprites.ts';
import { cn } from '@/lib/utils.ts';

// o 윤곽, b 몸, r 눈, w 이빨
const FILL: Record<string, string> = {
  o: 'var(--px-slime-violet-outline)',
  b: 'var(--px-item-dark)',
  r: 'var(--tone-danger-solid)',
  w: 'var(--px-item-metal)',
};

const BOSS: SpriteRows = [
  '..o..........o..',
  '..oo........oo..',
  '..obo......obo..',
  '..obboooooobbo..',
  '...obbbbbbbbo...',
  '..obbbbbbbbbbo..',
  '.obbbbbbbbbbbbo.',
  'obrrbbbbbbbbrrbo',
  'obbrrrbbbbrrrbbo',
  'obbbbbbbbbbbbbbo',
  'obbbwbwbbwbwbbbo',
  'obbbbwbwwbwbbbbo',
  'obbbbbbbbbbbbbbo',
  '.obbbbbbbbbbbbo.',
  'obbo.obbbbo.obbo',
  '.oo...oooo...oo.',
];

/** 마일스톤 보스. 쓰러지면 흐리게 */
export const Boss = ({ defeated }: { defeated: boolean }) => (
  <svg
    viewBox={`0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}`}
    width={SPRITE_SIZE * 4}
    height={SPRITE_SIZE * 4}
    shapeRendering="crispEdges"
    aria-hidden
    className={cn(
      'shrink-0',
      defeated ? 'opacity-40 grayscale' : 'animate-px-bob',
    )}
  >
    {rowsToRects(BOSS, FILL).map((r, i) => (
      <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
    ))}
  </svg>
);
