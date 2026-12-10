package com.pms.player

import com.pms.common.constant.SERVICE_ZONE
import com.pms.player.dto.WeekRecordResponse
import com.pms.player.quest.QuestWeek
import com.pms.player.quest.UserQuest
import java.time.LocalDate

/** 주별 기록. 소급분은 세지 않고, 기록이 없는 주도 0으로 채운다 */
object WeeklyRecords {

    /**
     * @param weeks 최신 주부터
     * @param quests [weeks] 범위의 퀘스트 달성 기록
     */
    fun of(weeks: List<QuestWeek>, activeEvents: List<ExpEvent>, quests: List<UserQuest>): List<WeekRecordResponse> {
        val questWeekById = quests.associate { requireNotNull(it.id) to it.weekStart }
        // 퀘스트 EXP는 지급 시각이 아니라 그 퀘스트의 주에 더한다 (지난주 퀘스트를 이번 주에 받을 수 있다)
        val eventsByWeek = activeEvents.filter { !it.backfilled }.groupBy {
            if (it.sourceType == ExpSourceType.QUEST) questWeekById[it.sourceId] else QuestWeek.of(it.awardedAt).start
        }
        val questCountByWeek = quests.groupingBy { it.weekStart }.eachCount()

        return weeks.map { week ->
            val events = eventsByWeek[week.start].orEmpty()
            val completions = events.filter {
                it.sourceType == ExpSourceType.TICKET || it.sourceType == ExpSourceType.SUBTASK
            }
            WeekRecordResponse(
                weekStart = week.start,
                weekEnd = week.end,
                completedTicketCount = completions.count { it.sourceType == ExpSourceType.TICKET },
                earnedExp = events.sumOf { it.amount },
                activeDays = completions.map { LocalDate.ofInstant(it.awardedAt, SERVICE_ZONE) }.toSet().size,
                completedQuestCount = questCountByWeek[week.start] ?: 0,
            )
        }
    }
}
