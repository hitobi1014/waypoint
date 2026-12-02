/**
 * 레벨/EXP가 들어갈 빈 자리 (게임화 기능 전용 placeholder).
 * 데이터가 없으므로 점선 빈 칸만 보여주고, 스크린리더에는 숨긴다.
 */
export const PlayerStatusSlot = () => {
  return (
    <div
      aria-hidden
      className="border-px-line text-muted-foreground hidden w-56 shrink-0 flex-col gap-1 border-2 border-dashed px-3 py-2 sm:flex"
    >
      <span>LV --</span>
      <div className="border-px-line h-4 border-2 border-dashed" />
      <span>EXP ----</span>
    </div>
  );
};
