const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const DARK_TEXT_COLOR = '#111827';
const LIGHT_TEXT_COLOR = '#FFFFFF';

export const isHexColor = (value: string) => HEX_COLOR_REGEX.test(value);

// WCAG 상대 휘도
const getRelativeLuminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// 배경색 위에서 대비가 더 큰 글자색 (흰색 vs 어두운 색)
export const getContrastTextColor = (hex: string) => {
  if (!isHexColor(hex)) return DARK_TEXT_COLOR;
  const darkLuminance = getRelativeLuminance(DARK_TEXT_COLOR);
  const luminance = getRelativeLuminance(hex);
  const contrastWithDark = (luminance + 0.05) / (darkLuminance + 0.05);
  const contrastWithLight = 1.05 / (luminance + 0.05);
  return contrastWithDark > contrastWithLight
    ? DARK_TEXT_COLOR
    : LIGHT_TEXT_COLOR;
};

// 전체 색상 범위에서 랜덤 hex (#RRGGBB, 대문자)
export const getRandomHexColor = () =>
  `#${Math.floor(Math.random() * 0x1000000)
    .toString(16)
    .padStart(6, '0')
    .toUpperCase()}`;
