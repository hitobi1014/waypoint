package com.pms.ticket

import com.pms.ticket.dto.ProjectProgress
import com.pms.ticket.dto.ProjectTicketCount
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface TicketRepository : JpaRepository<Ticket, Long> {

    /**
     * 여러 프로젝트의 Ticket 개수를 일괄 조회
     *
     * @param projectIds 조회할 프로젝트 ID 목록
     * @return 프로젝트별 Ticket 개수
     */
    @Query(
        """
        SELECT new com.pms.ticket.dto.ProjectTicketCount(t.projectId, COUNT(t))
        FROM Ticket t
        WHERE t.projectId IN :projectIds
        GROUP BY t.projectId
    """
    )
    fun countByProjectIdIn(projectIds: List<Long>): List<ProjectTicketCount>

    /**
     * 여러 프로젝트의 진행률을 일괄 조회
     *
     * Progress 계산 방식:
     * - DONE 상태 티켓 개수 / 전체 티켓 개수 × 100
     * - GROUP BY로 티켓이 있는 프로젝트만 반환 (0개 프로젝트는 Service에서 0% 처리)
     *
     * @param projectIds 조회할 프로젝트 ID 목록
     * @return 프로젝트별 진행률 (0-100)
     */
    @Query(
        """
        SELECT new com.pms.ticket.dto.ProjectProgress(
            t.projectId,
            CAST(SUM(CASE WHEN t.status = 'DONE' THEN 100 ELSE 0 END) / COUNT(t) AS int)
        )
        FROM Ticket t
        WHERE t.projectId IN :projectIds
        GROUP BY t.projectId
    """
    )
    fun calculateProgressByProjectIds(projectIds: List<Long>): List<ProjectProgress>
}