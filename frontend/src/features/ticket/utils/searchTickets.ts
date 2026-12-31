import type { TicketListResponse } from '@/features/ticket/types.ts';

/** 검색어를 티켓 번호로 읽는다. 번호가 아니면 null */
const parseKeyQuery = (keyword: string) => {
  const numberOnly = /^#?(\d+)$/.exec(keyword);
  if (numberOnly) return { projectKey: null, number: numberOnly[1] };

  // way12, way-12, way 12. 'way-' 처럼 치는 중이어도 그 프로젝트의 티켓을 보여준다.
  // 영문 3글자만 있으면 제목의 단어일 수 있어 번호로 보지 않는다
  const withKey = /^([a-z]{3})(?:\s*-\s*(\d*)|\s*(\d+))$/.exec(keyword);
  if (withKey) {
    return { projectKey: withKey[1], number: withKey[2] ?? withKey[3] };
  }
  return null;
};

/**
 * 제목에 검색어가 들어 있거나 번호가 맞는 티켓. 대소문자는 구분하지 않는다.
 * - `12`: 모든 프로젝트에서 번호에 12가 들어간 티켓 (WAY-12, DOD-112)
 * - `way12`, `WAY-12`: 그 프로젝트에서 12로 시작하는 번호 (WAY-12, WAY-120)
 */
export const searchTickets = (
  tickets: TicketListResponse[],
  search: string,
) => {
  const keyword = search.trim().toLowerCase();
  if (keyword === '') return tickets;

  const query = parseKeyQuery(keyword);
  const matchesKey = (key: string | undefined) => {
    // 화면이 서버보다 먼저 배포된 동안에는 응답에 번호가 없다
    if (!query || !key) return false;
    const [projectKey, number] = key.toLowerCase().split('-');
    return query.projectKey === null
      ? number.includes(query.number)
      : projectKey === query.projectKey && number.startsWith(query.number);
  };
  return tickets.filter(
    (ticket) =>
      matchesKey(ticket.key) || ticket.title.toLowerCase().includes(keyword),
  );
};
