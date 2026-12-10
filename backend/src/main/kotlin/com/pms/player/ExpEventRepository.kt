package com.pms.player

import org.springframework.data.domain.Limit
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import java.time.Instant

interface ExpEventRepository : JpaRepository<ExpEvent, Long> {

    fun findBySourceTypeAndSourceId(sourceType: ExpSourceType, sourceId: Long): ExpEvent?

    /** 누적 EXP. 소급분을 포함하고 회수분은 뺀다 */
    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM ExpEvent e WHERE e.userId = :userId AND e.revokedAt IS NULL")
    fun sumActiveExp(userId: Long): Long

    /** 유효한 이력 전체. stats와 업적 판정이 이 한 번의 조회로 계산한다 */
    fun findByUserIdAndRevokedAtIsNull(userId: Long): List<ExpEvent>

    /** "완료한 날" 판단에 쓰는 시각들. 회수분, 소급분, 마일스톤은 뺀다 */
    @Query(
        """
            SELECT e.awardedAt FROM ExpEvent e
            WHERE e.userId = :userId AND e.revokedAt IS NULL AND e.backfilled = false
              AND e.sourceType IN (com.pms.player.ExpSourceType.TICKET, com.pms.player.ExpSourceType.SUBTASK)
              AND e.awardedAt >= :from
        """
    )
    fun findCompletionTimes(userId: Long, from: Instant): List<Instant>

    /** 최근 이력. 회수한 것은 회수 시각 기준으로 위에 올라온다 */
    @Query(
        """
            SELECT e FROM ExpEvent e
            WHERE e.userId = :userId AND e.backfilled = false
            ORDER BY COALESCE(e.revokedAt, e.awardedAt) DESC, e.id DESC
        """
    )
    fun findRecent(userId: Long, limit: Limit): List<ExpEvent>
}
