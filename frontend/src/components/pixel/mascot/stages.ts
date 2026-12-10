/**
 * 레벨에 따른 마스코트 진화. 몸 색은 CSS 변수를 덮어써 바꾸고, 장식은 레이어를 더한다.
 * 아기 슬라임과 광휘는 16x16 격자 밖에 그린다 (svg 의 overflow: visible).
 */
import type { CSSProperties } from 'react';
import {
  type Equipment,
  getItemLayer,
} from '@/components/pixel/mascot/items.ts';
import {
  layer,
  type SpriteLayer,
  type SpriteRows,
} from '@/components/pixel/mascot/sprites.ts';

export type MascotStage = 1 | 2 | 3 | 4 | 5;

type SkinName = 'blue' | 'violet' | 'gold';

/** 단계가 시작되는 레벨 (높은 단계부터 검사한다) */
const STAGE_FROM_LEVEL: [MascotStage, number][] = [
  [5, 30],
  [4, 20],
  [3, 10],
  [2, 5],
];

export const getMascotStage = (level: number): MascotStage =>
  STAGE_FROM_LEVEL.find(([, from]) => level >= from)?.[0] ?? 1;

/** 다음 단계가 시작되는 레벨. 마지막 단계면 null */
export const getNextStageLevel = (level: number): number | null =>
  STAGE_FROM_LEVEL.findLast(([, from]) => from > level)?.[1] ?? null;

// 몸을 감싸는 <g> 에서 변수를 덮어쓰면 안쪽 rect 의 var() 색이 바뀐다
const skin = (name: SkinName) =>
  ({
    '--px-mascot-outline': `var(--px-slime-${name}-outline)`,
    '--px-mascot-body': `var(--px-slime-${name}-body)`,
    '--px-mascot-body-hi': `var(--px-slime-${name}-body-hi)`,
    '--mascot-core': `var(--px-slime-${name}-core)`,
    '--mascot-core-hi': 'var(--px-mascot-core)',
  }) as CSSProperties;

const SPROUT = layer({
  0: '.....gg..gg.....',
  1: '.....Gggggg.....',
  2: '........GG......',
  3: '.......GG.......',
});
const CROWN = layer({
  0: '....y..yy..y....',
  1: '....yy.yy.yy....',
  2: '....yyyyyyyy....',
  3: '....YrYYYYrY....',
});
const BABY_SLIME: SpriteRows = [
  '..oooo..',
  '.obbbbo.',
  'obhbbbbo',
  'obebbebo',
  'obbbbbbo',
  '.oooooo.',
];
const TWINKLE: SpriteRows = ['.s.', 'sss', '.s.'];

// 광휘: 몸 둘레의 반짝임 위치 (번갈아 흐리게)
const AURA: SpriteLayer[] = [
  [-3, 6],
  [-3, 11],
  [16, 5],
  [16, 10],
  [-1, 1],
  [14, 0],
  [1, -2],
  [12, -2],
  [-2, 15],
  [15, 15],
  [6, -3],
].map(([x, y], i) => ({
  rows: TWINKLE,
  x,
  y,
  style: i % 2 ? { opacity: 0.6 } : undefined,
}));

interface StageLook {
  skin?: SkinName;
  head?: SpriteRows;
  baby?: SkinName;
  aura?: boolean;
}

const STAGE_LOOKS: Record<MascotStage, StageLook> = {
  1: {},
  2: { head: SPROUT },
  3: { skin: 'blue', head: SPROUT },
  4: { skin: 'violet', head: CROWN, baby: 'blue' },
  5: { skin: 'gold', head: CROWN, baby: 'violet', aura: true },
};

/** 아기 슬라임이 오른쪽으로 삐져나오는 칸 수 (놓는 쪽에서 여백이 필요하다) */
const BABY_OVERFLOW = 6;

export const getStageOverflowRight = (stage: MascotStage) =>
  STAGE_LOOKS[stage].baby ? BABY_OVERFLOW : 0;

export const hasAura = (stage: MascotStage) => !!STAGE_LOOKS[stage].aura;

/**
 * 상태 레이어(첫 번째는 항상 몸)에 단계의 색과 장식, 착용 아이템을 얹는다.
 * 머리 아이템을 착용하면 진화의 머리 장식(새싹, 왕관)은 그리지 않는다.
 */
export const applyStage = (
  [body, ...face]: SpriteLayer[],
  stage: MascotStage,
  equipment?: Equipment,
): SpriteLayer[] => {
  const look = STAGE_LOOKS[stage];

  return [
    ...(look.aura ? AURA : []),
    { ...body, style: look.skin && skin(look.skin) },
    ...face,
    ...getItemLayer(equipment?.face),
    ...(equipment?.head
      ? getItemLayer(equipment.head)
      : look.head
        ? [{ rows: look.head }]
        : []),
    ...(look.baby
      ? [{ rows: BABY_SLIME, x: 14, y: 9, style: skin(look.baby) }]
      : []),
    ...getItemLayer(equipment?.hand),
  ];
};
