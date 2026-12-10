package com.pms.player.quest

import com.pms.common.constant.SERVICE_ZONE
import com.pms.player.ExpEvent
import com.pms.player.ExpSourceType
import com.pms.ticket.TicketPriority
import java.time.Instant
import java.time.LocalDate

/** 한 주의 퀘스트 현재값을 센다 */
object QuestCounter {

    /**
     * @param activeEvents 회수되지 않은 이력. 소급분은 여기서 뺀다
     * @param documentCreatedAt 볼 수 있는 문서의 작성 시각
     */
    fun count(quest: Quest, week: QuestWeek, activeEvents: List<ExpEvent>, documentCreatedAt: List<Instant>): Int {
        val events = activeEvents.filter { !it.backfilled && it.awardedAt in week }
        val tickets = events.filter { it.sourceType == ExpSourceType.TICKET }
        val subtasks = events.filter { it.sourceType == ExpSourceType.SUBTASK }

        return when (quest) {
            Quest.TICKET_5 -> tickets.size
            Quest.ACTIVE_3_DAYS -> (tickets + subtasks)
                .map { LocalDate.ofInstant(it.awardedAt, SERVICE_ZONE) }
                .toSet().size
            Quest.HIGH_2 -> tickets.count { it.priority == TicketPriority.HIGH || it.priority == TicketPriority.URGENT }
            Quest.ON_TIME_3 -> (tickets + subtasks).count { it.onTime }
            Quest.SUBTASK_5 -> subtasks.size
            Quest.DOCUMENT_1 -> documentCreatedAt.count { it in week }
        }
    }
}
