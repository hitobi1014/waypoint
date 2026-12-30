import { useEffect, useEffectEvent, useState } from 'react';
import { useLocation, useMatch, useNavigate } from 'react-router-dom';
import { MenuSearchDialog } from '@/features/shortcut/components/MenuSearchDialog.tsx';
import { ShortcutSheet } from '@/features/shortcut/components/ShortcutSheet.tsx';
import {
  hasOpenLayer,
  isMenuSearchKey,
  isTypingTarget,
} from '@/features/shortcut/keyboard.ts';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';
import { getPageShortcuts, type Shortcut } from '@/hooks/usePageShortcuts.ts';
import { MENU_GROUPS } from '@/layouts/menus.ts';
import { isFormPath } from '@/layouts/navigation.ts';
import { useLayoutUIStore } from '@/layouts/store.ts';
import { parseId } from '@/utils/parseId.ts';

/** 어디서나 쓰는 단축키를 듣고, 단축키로 여는 창(메뉴 검색, 단축키 안내)을 띄운다 */
export const Shortcuts = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isMobile = useIsMobile();
  const toggleSidebar = useLayoutUIStore((state) => state.toggleSidebar);
  const [opened, setOpened] = useState<'menu' | 'guide' | null>(null);
  // 안내를 여는 순간의 화면 단축키
  const [pageShortcuts, setPageShortcuts] = useState<Shortcut[]>([]);

  // 프로젝트 안이거나 프로젝트로 걸러 보는 중이면 새로 만드는 것도 그 프로젝트에 넣는다
  const projectPathId = parseId(
    useMatch('/projects/:projectId/*')?.params.projectId,
  );
  const filterProjectId = useProjectIdParam();
  const projectId = projectPathId ?? filterProjectId;

  const goTo = (code: string, label: string, path: string): Shortcut => ({
    code,
    keyText: code.replace(/^(Key|Digit)/, ''),
    label,
    action: () => navigate(path),
  });

  const createShortcuts = [
    goTo(
      'KeyN',
      '새 티켓',
      projectId ? `/tickets/new?projectId=${projectId}` : '/tickets/new',
    ),
    goTo('KeyP', '새 프로젝트', '/projects/new'),
    ...(projectPathId
      ? [
          goTo(
            'KeyM',
            '새 마일스톤',
            `/projects/${projectPathId}/milestones/new`,
          ),
          goTo('KeyD', '새 문서', `/projects/${projectPathId}/documents/new`),
        ]
      : []),
  ];

  const menuShortcuts = MENU_GROUPS.flat().flatMap(({ digit, label, path }) =>
    digit ? [goTo(`Digit${digit}`, label, path)] : [],
  );

  // 모바일에는 사이드 패널이 없다
  const layoutShortcuts: Shortcut[] = isMobile
    ? []
    : [
        {
          code: 'BracketRight',
          keyText: ']',
          label: '사이드 패널 접기/펼치기',
          action: toggleSidebar,
        },
      ];

  const openGuide = () => {
    setPageShortcuts(getPageShortcuts());
    setOpened('guide');
  };

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // 글자를 입력하다가도 열 수 있다
    if (isMenuSearchKey(event)) {
      // 브라우저의 주소창 검색이 대신 열리지 않게 한다
      event.preventDefault();
      if (event.repeat) return;
      if (opened === 'menu') setOpened(null);
      // 다른 창에 쓰던 내용이 사라지지 않게, 열린 창이 있으면 열지 않는다
      else if (!hasOpenLayer()) setOpened('menu');
      return;
    }

    // 이미 다른 곳에서 쓴 키(끌어 옮기는 중의 화살표 등)는 건드리지 않는다
    if (event.defaultPrevented || event.repeat || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTypingTarget(event.target) || hasOpenLayer()) return;

    if (event.shiftKey) {
      if (event.code !== 'Slash') return;
      event.preventDefault();
      openGuide();
      return;
    }

    // 작성 화면에서는 입력란 밖을 누른 뒤의 키 하나로 화면이 바뀌어 쓰던 내용이 사라질 수 있다
    if (isFormPath(pathname)) return;

    const shortcut = [
      ...getPageShortcuts(),
      ...createShortcuts,
      ...menuShortcuts,
      ...layoutShortcuts,
    ].find(({ code }) => code === event.code);
    if (!shortcut) return;
    // 옮겨 간 입력란에 누른 글자가 들어가지 않게 한다
    event.preventDefault();
    shortcut.action();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const close = () => setOpened(null);

  return (
    <>
      <MenuSearchDialog
        open={opened === 'menu'}
        createShortcuts={createShortcuts}
        onMove={navigate}
        onShowGuide={openGuide}
        onClose={close}
      />
      <ShortcutSheet
        open={opened === 'guide'}
        pageShortcuts={pageShortcuts}
        createShortcuts={createShortcuts}
        menuShortcuts={menuShortcuts}
        layoutShortcuts={layoutShortcuts}
        onClose={close}
      />
    </>
  );
};
