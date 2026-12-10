package com.pms.ticket

import com.pms.ticket.dto.MilestoneTicketCount
import com.pms.ticket.dto.ProjectProgress
import com.pms.ticket.dto.ProjectTicketCount
import com.pms.ticket.dto.SubtaskCount
import com.pms.ticket.dto.TicketStatusCount
import jakarta.persistence.LockModeType
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Lock
import org.springframework.data.jpa.repository.Query

interface TicketRepository : JpaRepository<Ticket, Long>, TicketRepositoryCustom {

    /**
     * 티켓 행을 잠그고 조회한다 (SELECT ... FOR UPDATE). 상태를 바꾸는 트랜잭션은 이 메서드로 읽어야 한다.
     * 같은 티켓의 다른 요청은 커밋까지 기다렸다가 바뀐 상태를 읽는다.
     * 같은 트랜잭션에서 이 티켓을 먼저 조회했다면 영속성 컨텍스트의 옛 값이 남으므로 첫 조회여야 한다.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Ticket t WHERE t.id = :id")
    fun findByIdForUpdate(id: Long): Ticket?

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
        WHERE t.projectId IN :projectIds AND t.parentTicketId IS NULL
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
        WHERE t.projectId IN :projectIds AND t.parentTicketId IS NULL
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
            WHERE t.projectId = :projectId AND t.parentTicketId IS NULL
            GROUP BY t.status
        """
    )
    fun countByProjectIdGroupByStatus(projectId: Long): List<TicketStatusCount>

    /**
     * 특정 프로젝트의 최근 티켓 5개 (DONE 제외, 수정일 기준, 서브태스크 제외)
     */
    fun findTop5ByProjectIdAndStatusNotAndParentTicketIdIsNullOrderByUpdatedAtDesc(
        projectId: Long,
        status: TicketStatus,
    ): List<Ticket>

    /**
     * 마일스톤별 티켓 개수 (전체/완료, 서브태스크 제외)
     *
     * 프로젝트 상세와 마일스톤 목록이 함께 쓰므로, 집계 기준(서브태스크 제외)을 여기서만 관리한다.
     */
    @Query(
        """
            SELECT new com.pms.ticket.dto.MilestoneTicketCount(
                t.milestoneId,
                COUNT(t),
                SUM(CASE WHEN t.status = 'DONE' THEN 1 ELSE 0 END)
            )
            FROM Ticket t
            WHERE t.projectId = :projectId AND t.milestoneId IS NOT NULL AND t.parentTicketId IS NULL
            GROUP BY t.milestoneId
        """
    )
    fun countTicketsByMilestones(projectId: Long): List<MilestoneTicketCount>

    /**
     * DONE 제외한 티켓 총 개수 (더보기 표시용, 서브태스크 제외)
     */
    @Query(
        """
            SELECT COUNT(t)
            FROM Ticket t
            WHERE t.projectId = :projectId AND t.status <> :status AND t.parentTicketId IS NULL
        """
    )
    fun countByProjectIdAndStatusNot(projectId: Long, status: TicketStatus): Long

    /**
     * 같은 프로젝트, 상태(칸반 컬럼)의 마지막 position (티켓 없으면 -1)
     * 서브태스크는 칸반 컬럼에 없으므로 제외한다.
     */
    @Query(
        """
            SELECT COALESCE(MAX(t.position), -1) 
            FROM Ticket t
            WHERE t.projectId = :projectId AND t.status = :status AND t.parentTicketId IS NULL
        """
    )
    fun findMaxPosition(projectId: Long, status: TicketStatus): Int

    /**
     * 같은 부모 티켓의 서브태스크 중 마지막 position (서브태스크 없으면 -1)
     */
    @Query(
        """
            SELECT COALESCE(MAX(t.position), -1)
            FROM Ticket t
            WHERE t.parentTicketId = :parentTicketId
        """
    )
    fun findMaxSubtaskPosition(parentTicketId: Long): Int

    /** 마일스톤에 해당 상태의 티켓이 있는지 (서브태스크 제외, 마일스톤 티켓 개수와 같은 기준) */
    fun existsByMilestoneIdAndStatusAndParentTicketIdIsNull(milestoneId: Long, status: TicketStatus): Boolean

    /**
     * 부모 티켓의 서브태스크 목록 (position > id 순)
     */
    fun findByParentTicketIdOrderByPositionAscIdAsc(parentTicketId: Long): List<Ticket>

    /**
     * 부모 티켓별 서브태스크 개수 (전체/완료). 서브태스크가 없는 부모는 결과에 포함되지 않는다.
     */
    @Query(
        """
            SELECT new com.pms.ticket.dto.SubtaskCount(
                t.parentTicketId,
                COUNT(t),
                SUM(CASE WHEN t.status = 'DONE' THEN 1 ELSE 0 END)
            )
            FROM Ticket t
            WHERE t.parentTicketId IN :parentTicketIds
            GROUP BY t.parentTicketId
        """
    )
    fun countSubtasksByParentIds(parentTicketIds: Collection<Long>): List<SubtaskCount>
}
