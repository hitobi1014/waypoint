/**
 * 마스코트 "몽이"(가칭) 스프라이트 데이터. 16x16 격자, 한 글자 = 한 픽셀.
 * 도트를 고치려면 이 파일의 문자열만 바꾸면 된다 (렌더러는 Mascot.tsx).
 *
 * 글자 -> 색 (Mascot.tsx 의 FILL)
 *   o 윤곽   b 몸통   h 몸통 하이라이트   c 코어   w 코어 중심
 *   e 눈     s 반짝임/z
 *   .  투명
 */
import type { CSSProperties } from 'react';

export type MascotState = 'idle' | 'working' | 'done' | 'empty' | 'error';

export const SPRITE_SIZE = 16;

export type SpriteRows = readonly string[];

/** 지정한 줄만 채우고 나머지는 빈 줄로 채운다 */
export const layer = (rows: Record<number, string>): SpriteRows =>
  Array.from(
    { length: SPRITE_SIZE },
    (_, y) => rows[y] ?? '.'.repeat(SPRITE_SIZE),
  );

// 아래가 평평하고 위가 둥근 모찌형 젤리, 가슴에 빛나는 코어
export const BODY: SpriteRows = [
  '................',
  '................',
  '................',
  '....oooooooo....',
  '..oobbbbbbbboo..',
  '.obhhbbbbbbbbbo.',
  '.obhbbbbbbbbbbo.',
  'obbbbbbbbbbbbbbo',
  'obbbbbbbbbbbbbbo',
  'obbbbbbbbbbbbbbo',
  'obbbbbbccbbbbbbo',
  'obbbbbcwwcbbbbbo',
  'obbbbbbccbbbbbbo',
  '.obbbbbbbbbbbbo.',
  '..oooooooooooo..',
  '................',
];

const EYES_OPEN = layer({
  8: '....ee....ee....',
  9: '....ee....ee....',
});
const EYES_BLINK = layer({
  9: '....ee....ee....',
});
const EYES_DOWN = layer({
  9: '....ee....ee....',
  10: '....ee....ee....',
});
const EYES_HAPPY = layer({
  8: '....e......e....',
  9: '...e.e....e.e...',
});
const EYES_SLEEPY = layer({
  9: '...eee....eee...',
});
const EYES_ERROR = layer({
  8: '...e........e...',
  9: '....e......e....',
  10: '...e........e...',
});

const SPARKLES = layer({
  0: '.............s..',
  1: '..s.........sss.',
  2: '.sss.........s..',
  3: '..s.............',
});
const ZZZ = layer({
  0: '............sss.',
  1: '.............s..',
  2: '............sss.',
});

/** 한 줄에서 같은 글자가 이어지면 rect 하나로 합친다. fill 에 없는 글자는 투명 */
export function rowsToRects(rows: SpriteRows, fill: Record<string, string>) {
  const rects: { x: number; y: number; w: number; fill: string }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let end = x;
      while (end + 1 < row.length && row[end + 1] === ch) end += 1;
      if (fill[ch]) rects.push({ x, y, w: end - x + 1, fill: fill[ch] });
      x = end + 1;
    }
  });
  return rects;
}

export interface SpriteLayer {
  rows: SpriteRows;
  /** index.css 의 animate-px-* 이름 */
  animation?: string;
  /** 격자 안에서 놓을 위치 (기본 0, 0) */
  x?: number;
  y?: number;
  style?: CSSProperties;
}

export interface SpriteFrame {
  /** 아래에서 위로 쌓이는 레이어 */
  layers: SpriteLayer[];
}

export const SPRITES: Record<MascotState, SpriteFrame> = {
  idle: {
    layers: [
      { rows: BODY },
      { rows: EYES_OPEN, animation: 'animate-px-eye-open' },
      { rows: EYES_BLINK, animation: 'animate-px-eye-closed' },
    ],
  },
  working: { layers: [{ rows: BODY }, { rows: EYES_DOWN }] },
  done: {
    layers: [
      { rows: BODY },
      { rows: EYES_HAPPY },
      { rows: SPARKLES, animation: 'animate-px-spark' },
    ],
  },
  empty: {
    layers: [
      { rows: BODY },
      { rows: EYES_SLEEPY },
      { rows: ZZZ, animation: 'animate-px-blink' },
    ],
  },
  error: { layers: [{ rows: BODY }, { rows: EYES_ERROR }] },
};
