/** 업적 메달 도트. 미획득은 어둡게 */
export const Medal = ({ earned }: { earned: boolean }) => (
  <svg
    width={48}
    height={48}
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    aria-hidden
    className="shrink-0"
  >
    <path
      fill={earned ? 'var(--tone-khaki-solid)' : 'var(--px-line)'}
      d="M5 1h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V5h2V3h2z"
    />
    <path
      fill={earned ? 'var(--px-gold-lo)' : 'var(--px-item-dark)'}
      d="M6 5h4v1h1v4h-1v1H6v-1H5V6h1z"
    />
  </svg>
);
