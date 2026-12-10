package com.pms.player

import com.pms.common.constant.SERVICE_ZONE
import com.pms.ticket.TicketPriority
import java.time.Instant
import java.time.LocalDate

/**
 * 지급액 규칙
 */
object ExpPolicy {

    const val SUBTASK_EXP = 5
    const val MILESTONE_EXP = 50

    private const val ON_TIME_BONUS_PERCENT = 20

    /**
     * 티켓/서브태스크 완료 지급액.
     * 완료 "날짜"는 서버 시간대가 아니라 서울 기준이며, 마감일 당일까지 보너스를 준다.
     */
    fun ticketExp(isSubtask: Boolean, priority: TicketPriority, dueDate: LocalDate?, completedAt: Instant): Int {
        val base = if (isSubtask) SUBTASK_EXP else baseExp(priority)
        return if (isOnTime(dueDate, completedAt)) base + base * ON_TIME_BONUS_PERCENT / 100 else base
    }

    /** 마감일이 있고 서울 기준 완료 날짜가 마감일 이내인지 */
    fun isOnTime(dueDate: LocalDate?, completedAt: Instant): Boolean =
        dueDate != null && !LocalDate.ofInstant(completedAt, SERVICE_ZONE).isAfter(dueDate)

    private fun baseExp(priority: TicketPriority): Int = when (priority) {
        TicketPriority.LOW -> 10
        TicketPriority.MEDIUM -> 20
        TicketPriority.HIGH -> 30
        TicketPriority.URGENT -> 50
    }
}
