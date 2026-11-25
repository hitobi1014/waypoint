// FullCalendar가 eventOrder 함수에 넘기는 이벤트 중, 정렬에 필요한 부분만 표현한 타입
interface OrderableEvent {
  title: string;
  extendedProps: { isSubtask?: boolean };
}

/**
 * 같은 날 칸 안에서 부모 티켓을 서브태스크보다 앞에 두고, 같은 종류끼리는 제목순으로 정렬한다.
 *
 * FullCalendar의 eventOrder 비교 함수 규칙:
 * - 음수를 반환하면 a가 앞, 양수면 b가 앞, 0이면 같은 순서
 * - isSubtask: 부모 → false(0), 서브태스크 → true(1) 이므로 뺄셈 결과가 곧 순서가 된다
 * - 부모/서브태스크 구분이 같아서 결과가 0이면(`||`의 오른쪽) 제목순으로 정한다
 *
 * FullCalendar의 타입 정의가 인자를 `unknown`으로 선언해 두어서,
 * 함수 안에서 한 번 우리가 쓰는 모양(OrderableEvent)으로 좁혀 쓴다.
 */
export const compareParentFirst = (a: unknown, b: unknown): number => {
  const x = a as OrderableEvent;
  const y = b as OrderableEvent;

  return (
    Number(x.extendedProps.isSubtask === true) -
      Number(y.extendedProps.isSubtask === true) ||
    x.title.localeCompare(y.title, 'ko')
  );
};
