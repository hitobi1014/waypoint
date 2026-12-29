const hasBalancedParens = (text: string) => {
  let depth = 0;
  for (const char of text) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
};

/** 링크와 이미지의 괄호 안(주소 "제목"). 공백이나 짝이 안 맞는 괄호가 있는 주소는 <> 로 감싼다 */
export const formatDestination = (href?: unknown, title?: unknown) => {
  const url = String(href ?? '');
  const isSafe = !/[\s<>]/.test(url) && hasBalancedParens(url);
  const destination = isSafe ? url : `<${url.replace(/[<>]/g, '\\$&')}>`;
  return title
    ? `${destination} "${String(title).replace(/["\\]/g, '\\$&')}"`
    : destination;
};
