interface ParentTicketNameProps {
  /** 부모 티켓 제목. 서브태스크가 아니면 null 이고 아무것도 표시하지 않는다 */
  title: string | null;
}

// 목록에서 서브태스크를 구분하는 표시 (예: ↳ 부모 티켓 제목). 캘린더의 서브태스크와 같은 기호를 쓴다
export const ParentTicketName = ({ title }: ParentTicketNameProps) => {
  if (title == null) return null;
  return (
    <p className="text-muted-foreground truncate" title={`상위 티켓: ${title}`}>
      <span aria-hidden>↳ </span>
      <span className="sr-only">상위 티켓 </span>
      {title}
    </p>
  );
};
