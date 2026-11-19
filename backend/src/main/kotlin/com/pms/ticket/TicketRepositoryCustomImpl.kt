package com.pms.ticket

import com.pms.project.QProject.project
import com.pms.ticket.QTicket.ticket
import com.querydsl.core.types.OrderSpecifier
import com.querydsl.jpa.JPAExpressions
import com.querydsl.jpa.impl.JPAQueryFactory
import java.time.LocalDate

class TicketRepositoryCustomImpl(
    private val queryFactory: JPAQueryFactory,
) : TicketRepositoryCustom {
    override fun findProjectsTickets(
        projectId: Long?,
        dueDateFrom: LocalDate?,
        dueDateTo: LocalDate?,
        includeSubtasks: Boolean,
    ): List<Ticket> {

        // 전체 조회일 때만: 삭제되지 않은 프로젝트의 티켓으로 한정
        val activeProjectOnly = if (projectId == null) {
            ticket.projectId.`in`(
                JPAExpressions.select(project.id).from(project)
            )
        } else {
            null
        }

        val hasDateFilter = dueDateFrom != null || dueDateTo != null
        val orders: List<OrderSpecifier<*>> = when {
            // 날짜 파라미터가 있으면: dueDate > position > id
            hasDateFilter -> listOf(
                ticket.dueDate.asc(),
                ticket.position.asc(),
                ticket.id.asc(),
            )
            // 전체 조회(기존 순서): projectId > status > position > id
            projectId == null -> listOf(
                ticket.projectId.asc(),
                ticket.status.asc(),
                ticket.position.asc(),
                ticket.id.asc(),
            )
            // 특정 프로젝트 조회(기존 순서): status > position > id
            else -> listOf(
                ticket.status.asc(),
                ticket.position.asc(),
                ticket.id.asc(),
            )
        }

        return queryFactory
            .selectFrom(ticket)
            .where(
                projectId?.let { ticket.projectId.eq(it) },
                activeProjectOnly,
                dueDateFrom?.let { ticket.dueDate.goe(it) },
                dueDateTo?.let { ticket.dueDate.loe(it) },
                if (includeSubtasks) null else ticket.parentTicketId.isNull,
            )
            .orderBy(*orders.toTypedArray())
            .fetch()
    }
}