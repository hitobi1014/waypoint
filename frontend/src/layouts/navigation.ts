// 사이드바와 모바일 탭바가 같은 기준으로 현재 메뉴를 판단한다
export const isPathActive = (pathname: string, path: string) =>
  path === '/' ? pathname === '/' : pathname.startsWith(path);

/** 생성/수정 화면인지 */
export const isFormPath = (pathname: string) => /\/(new|edit)$/.test(pathname);
