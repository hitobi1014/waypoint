/**
 * 현재 시각은 이 추상 클래스로만 얻는다 (`new Date()` 직접 호출 금지).
 * 테스트에서는 시각을 고정하거나 옮길 수 있는 구현으로 교체한다.
 */
export abstract class Clock {
  abstract now(): Date;
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
