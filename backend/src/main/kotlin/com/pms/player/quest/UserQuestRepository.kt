package com.pms.player.quest

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import java.time.LocalDate

interface UserQuestRepository : JpaRepository<UserQuest, Long> {

    /** [since] 주 이후의 기록과, 그 전이라도 아직 안 본 기록 (달성순) */
    @Query(
        """
            SELECT q FROM UserQuest q
            WHERE q.userId = :userId AND (q.weekStart >= :since OR q.seenAt IS NULL)
            ORDER BY q.completedAt, q.id
        """
    )
    fun findRecentOrUnseen(userId: Long, since: LocalDate): List<UserQuest>

    fun findByUserIdAndWeekStartGreaterThanEqual(userId: Long, weekStart: LocalDate): List<UserQuest>

    fun findByUserIdAndIdIn(userId: Long, ids: Collection<Long>): List<UserQuest>
}
