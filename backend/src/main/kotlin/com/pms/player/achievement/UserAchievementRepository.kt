package com.pms.player.achievement

import org.springframework.data.jpa.repository.JpaRepository

interface UserAchievementRepository : JpaRepository<UserAchievement, Long> {

    /** 획득순 */
    fun findByUserIdOrderByEarnedAtAscIdAsc(userId: Long): List<UserAchievement>
}
