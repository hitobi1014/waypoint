package com.pms.ticket

import com.pms.ticket.dto.MilestoneTicketCount
import com.pms.ticket.dto.ProjectProgress
import com.pms.ticket.dto.ProjectTicketCount
import com.pms.ticket.dto.TicketStatusCount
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

    /**
     * 특정 프로젝트의 상태별 티켓 개수
     */
    @Query(
        """
            SELECT new com.pms.ticket.dto.TicketStatusCount(t.status, COUNT(t))
            FROM Ticket t
            WHERE t.projectId = :projectId
            GROUP BY t.status
        """
    )
    fun countByProjectIdGroupByStatus(projectId: Long): List<TicketStatusCount>

    /**
     * 특정 프로젝트의 최근 티켓 5개 (DONE 제외, 수정일 기준)
     */
    fun findTop5ByProjectIdAndStatusNotOrderByUpdatedAtDesc(
        projectId: Long,
        status: TicketStatus,
    ): List<Ticket>

    /**
     * 마일스톤별 티켓 개수 (전체/완료)
     */
    @Query(
        """
            SELECT new com.pms.ticket.dto.MilestoneTicketCount(
                t.milestoneId,
                COUNT(t),
                SUM(CASE WHEN t.status = 'DONE' THEN 1 ELSE 0 END)
            )
            FROM Ticket t
            WHERE t.projectId = :projectId AND t.milestoneId IS NOT NULL
            GROUP BY t.milestoneId
        """
    )
    fun countTicketsByMilestones(projectId: Long): List<MilestoneTicketCount>

    /**
     * DONE 제외한 티켓 총 개수 (더보기 표시용)
     */
    fun countByProjectIdAndStatusNot(projectId: Long, status: TicketStatus): Long

    /**
     * 같은 프로젝트, 상태(칸반 컬럼)의 마지막 position (티켓 없으면 -1)
     */
    @Query(
        """
            SELECT COALESCE(MAX(t.position), -1) 
            FROM Ticket t
            WHERE t.projectId = :projectId AND t.status = :status
        """
    )
    fun findMaxPosition(projectId: Long, status: TicketStatus): Int

    /**
     * 특정 프로젝트의 티켓 목록 (상태 > position > id 순)
     */
    fun findByProjectIdOrderByStatusAscPositionAscIdAsc(projectId: Long): List<Ticket>

    /**
     * 삭제되지 않은 프로젝트의 티켓 전체 목록 (프로젝트 > 상태 > position > id 순)
     *
     * 티켓은 projectId만 가지므로 프로젝트가 soft delete 되어도 티켓은 남아 있다.
     * 서브쿼리의 Project에는 @SQLRestriction이 적용되어 삭제된 프로젝트의 티켓은 제외된다.
     */
    @Query(
        """
            SELECT t
            FROM Ticket t
            WHERE t.projectId IN (SELECT p.id FROM Project p)
            ORDER BY t.projectId, t.status, t.position, t.id
        """
    )
    fun findAllInActiveProjects(): List<Ticket>
}