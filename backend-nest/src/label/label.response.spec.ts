import { describe, expect, it } from 'vitest';
import { sortLabelsByName } from './dto/label.response.js';

describe('sortLabelsByName', () => {
  it('이름순 (UTF-16 코드 유닛 순: 대문자 < 소문자 < 한글)', () => {
    const names = sortLabelsByName(['b', 'a', 'B', '가', 'A', '나'].map((name) => ({ name }))).map((l) => l.name);
    expect(names).toEqual(['A', 'B', 'a', 'b', '가', '나']);
  });

  it('입력을 바꾸지 않는다', () => {
    const input = [{ name: 'b' }, { name: 'a' }];
    sortLabelsByName(input);
    expect(input.map((l) => l.name)).toEqual(['b', 'a']);
  });
});
