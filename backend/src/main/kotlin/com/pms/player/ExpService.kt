package com.pms.player

import com.pms.milestone.Milestone
import com.pms.milestone.MilestoneStatus
import com.pms.ticket.Ticket
import com.pms.ticket.TicketRepository
import com.pms.ticket.TicketStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.time.Instant

/**
 * EXP 지급과 회수는 모두 여기를 지난다.
 *
 * 상태 변경과 함께 커밋되거나 함께 롤백되어야 하므로 호출자의 트랜잭션이 필수다(MANDATORY).
 * 동시 요청은 호출자가 대상 행을 잠가서 막는다.
 */
@Service
@Transactional(propagation = Propagation.MANDATORY)
class ExpService(
    private val expEventRepository: ExpEventRepository,
    private val ticketRepository: TicketRepository,
    private val clock: Clock,
) {

    /**
     * 티켓의 현재 상태에 이력을 맞춘다. 상태가 바뀌었거나 새로 만든 경우에,
     * 우선순위·마감일·제목까지 모두 반영한 뒤 호출한다.
     *
     * @param userId 상태를 바꾼 계정. 이력이 이미 있으면 처음 받은 계정의 것으로 남는다
     */
    fun syncTicket(ticket: Ticket, userId: Long) {
        val isSubtask = ticket.parentTicketId != null
        val sourceType = if (isSubtask) ExpSourceType.SUBTASK else ExpSourceType.TICKET
        val sourceId = requireNotNull(ticket.id)

        if (ticket.status != TicketStatus.DONE) {
            revoke(sourceType, sourceId)
            return
        }
        grant(sourceType, sourceId) { now ->
            ExpEvent(
                userId = userId,
                sourceType = sourceType,
                sourceId = sourceId,
                title = ticket.title,
                amount = ExpPolicy.ticketExp(isSubtask, ticket.priority, ticket.dueDate, now),
                awardedAt = now,
                priority = ticket.priority.takeUnless { isSubtask },
                onTime = ExpPolicy.isOnTime(ticket.dueDate, now),
            )
        }
    }

    /**
     * 업적 보상 지급. 업적은 회수하지 않으므로 이 이력도 회수되지 않는다.
     * @param silent 첫 판정의 보상이면 true. 누적 EXP에만 넣고 최근 이력에서 뺀다
     */
    fun grantAchievement(userId: Long, userAchievementId: Long, title: String, amount: Int, silent: Boolean): ExpEvent =
        expEventRepository.save(
            ExpEvent(
                userId = userId,
                sourceType = ExpSourceType.ACHIEVEMENT,
                sourceId = userAchievementId,
                title = title,
                amount = amount,
                awardedAt = clock.instant(),
                backfilled = silent,
            )
        )

    /** 퀘스트 보상 지급. 달성한 퀘스트는 회수하지 않으므로 이 이력도 회수되지 않는다 */
    fun grantQuest(userId: Long, userQuestId: Long, title: String, amount: Int): ExpEvent =
        expEventRepository.save(
            ExpEvent(
                userId = userId,
                sourceType = ExpSourceType.QUEST,
                sourceId = userQuestId,
                title = title,
                amount = amount,
                awardedAt = clock.instant(),
            )
        )

    /**
     * 마일스톤의 현재 상태에 이력을 맞춘다. 상태가 바뀐 경우에 호출한다.
     * 빈 마일스톤을 완료 처리해 얻지 못하도록, DONE이 되는 시점에 완료 티켓이 있어야 지급하거나 되살린다.
     */
    fun syncMilestone(milestone: Milestone, userId: Long) {
        val sourceId = requireNotNull(milestone.id)

        if (milestone.status != MilestoneStatus.DONE) {
            revoke(ExpSourceType.MILESTONE, sourceId)
            return
        }
        if (!ticketRepository.existsByMilestoneIdAndStatusAndParentTicketIdIsNull(sourceId, TicketStatus.DONE)) return

        grant(ExpSourceType.MILESTONE, sourceId) { now ->
            ExpEvent(
                userId = userId,
                sourceType = ExpSourceType.MILESTONE,
                sourceId = sourceId,
                title = milestone.title,
                amount = ExpPolicy.MILESTONE_EXP,
                awardedAt = now,
            )
        }
    }

    /** 대상 하나당 이력은 1건이다. 있으면 되살리고 없을 때만 만든다 */
    private fun grant(sourceType: ExpSourceType, sourceId: Long, newEvent: (Instant) -> ExpEvent) {
        val existing = expEventRepository.findBySourceTypeAndSourceId(sourceType, sourceId)
        if (existing != null) {
            existing.restore()
        } else {
            expEventRepository.save(newEvent(clock.instant()))
        }
    }

    private fun revoke(sourceType: ExpSourceType, sourceId: Long) {
        expEventRepository.findBySourceTypeAndSourceId(sourceType, sourceId)?.revoke(clock.instant())
    }
}
