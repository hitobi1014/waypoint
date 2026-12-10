/**
 * 착용 아이템 도트. 부위: 머리(진화 장식을 대신한다), 얼굴, 손(몸 왼쪽).
 * 글자 -> 색은 Mascot.tsx 의 FILL. 오른쪽은 아기 슬라임 자리라 손은 왼쪽에 둔다.
 */
import {
  layer,
  type SpriteLayer,
  type SpriteRows,
} from '@/components/pixel/mascot/sprites.ts';

export type ItemCode =
  'RIBBON' | 'HEADPHONE' | 'WIZARD_HAT' | 'GLASSES' | 'SWORD' | 'STAFF';

export type ItemSlot = 'head' | 'face' | 'hand';

export type Equipment = Record<ItemSlot, ItemCode | null>;

export const ITEM_SLOT: Record<ItemCode, ItemSlot> = {
  RIBBON: 'head',
  HEADPHONE: 'head',
  WIZARD_HAT: 'head',
  GLASSES: 'face',
  SWORD: 'hand',
  STAFF: 'hand',
};

const SWORD: SpriteRows = [
  '..o..',
  '.omo.',
  '.omo.',
  '.omo.',
  '.omo.',
  '.omo.',
  'yyyyy',
  '..Y..',
  '..Y..',
  '..y..',
];
const STAFF: SpriteRows = [
  '.ppp.',
  'pmppp',
  'ppppp',
  '.ppp.',
  '..Y..',
  '..Y..',
  '..Y..',
  '..Y..',
  '..Y..',
  '..Y..',
  '..Y..',
  '..Y..',
];

const ITEM_LAYERS: Record<ItemCode, SpriteLayer> = {
  RIBBON: {
    rows: layer({
      1: '.........pp..pp.',
      2: '.........ppYYpp.',
      3: '.........pp..pp.',
    }),
  },
  HEADPHONE: {
    rows: layer({
      1: '....kkkkkkkk....',
      2: '..kk........kk..',
      3: '.kk..........kk.',
      4: '.k............k.',
      5: '.k............k.',
      6: 'pp............pp',
      7: 'pp............pp',
      8: 'pp............pp',
      9: 'pp............pp',
    }),
  },
  WIZARD_HAT: {
    // 몸보다 한 칸 위로 올려 고깔을 길게 보여준다
    y: -1,
    rows: layer({
      0: '........vv......',
      1: '.......vvv......',
      2: '......vvyvv.....',
      3: '.....vvvvvvv....',
      4: '..vvvvvvvvvvvv..',
    }),
  },
  GLASSES: {
    rows: layer({
      7: '...kkkk..kkkk...',
      8: '..k....kk....k..',
      9: '..k....kk....k..',
      10: '...kkkk..kkkk...',
    }),
  },
  SWORD: { rows: SWORD, x: -3, y: 4 },
  STAFF: { rows: STAFF, x: -3, y: 3 },
};

/** 손 아이템이 왼쪽으로 삐져나오는 칸 수 */
export const getItemOverflowLeft = (equipment?: Equipment) =>
  equipment?.hand ? 3 : 0;

export const getItemLayer = (code: ItemCode | null | undefined) =>
  code ? [ITEM_LAYERS[code]] : [];
