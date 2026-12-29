type NavigatorWithUAData = Navigator & {
  userAgentData?: { platform?: string };
};

export const isMac =
  typeof navigator !== 'undefined' &&
  /mac/i.test(
    (navigator as NavigatorWithUAData).userAgentData?.platform ??
      navigator.platform,
  );

/** 저장 버튼의 aria-keyshortcuts 값 (useSubmitShortcut 과 같은 키) */
export const SUBMIT_KEYS = isMac ? 'Meta+Enter' : 'Control+Enter';
