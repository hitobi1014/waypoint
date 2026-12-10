package com.pms.player.dto

import com.pms.player.quest.Quest
import java.time.Instant
import java.time.LocalDate

data class WeeklyQuestsResponse(
    val weekStart: LocalDate,
    val weekEnd: LocalDate,
    val quests: List<QuestResponse>,
)

data class QuestResponse(
    val code: Quest,
    val name: String,
    val rewardExp: Int,
    val progress: ProgressResponse,
    val completedAt: Instant?,
) {
    companion object {
        /** 달성한 퀘스트는 이후 조건이 깨져도 진행률을 가득 찬 것으로 보여준다 */
        fun of(quest: Quest, completedAt: Instant?, current: Int) = QuestResponse(
            code = quest,
            name = quest.displayName,
            rewardExp = quest.rewardExp,
            progress = ProgressResponse(
                current = if (completedAt != null) quest.target else minOf(current, quest.target),
                target = quest.target,
            ),
            completedAt = completedAt,
        )
    }
}

/** id는 달성 기록 ID */
data class UnseenQuest(
    val id: Long,
    val name: String,
    val rewardExp: Int,
)

data class WeekRecordResponse(
    val weekStart: LocalDate,
    val weekEnd: LocalDate,
    val completedTicketCount: Int,
    val earnedExp: Int,
    val activeDays: Int,
    val completedQuestCount: Int,
)
