type NavigatorWithUAData = Navigator & {
  userAgentData?: { platform?: string };
};

export const isMac =
  typeof navigator !== 'undefined' &&
  /mac/i.test(
    (navigator as NavigatorWithUAData).userAgentData?.platform ??
      navigator.platform,
  );
