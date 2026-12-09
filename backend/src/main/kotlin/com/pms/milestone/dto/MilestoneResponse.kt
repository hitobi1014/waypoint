package com.pms.milestone.dto

import com.pms.milestone.Milestone
import com.pms.milestone.MilestoneStatus
import java.time.Instant
import java.time.LocalDate

data class MilestoneResponse(
    val id: Long,
    val projectId: Long,
    val title: String,
    val description: String?,
    val startDate: LocalDate?,
    val dueDate: LocalDate?,
    val status: MilestoneStatus,
    val updatedAt: Instant,
    val totalTickets: Int,          // 마일스톤에 속한 전체 티켓 수 (서브태스크 제외)
    val doneTickets: Int            // 그중 완료(DONE) 티켓 수
)

/**
 * 티켓 개수는 Entity에 없는 집계 값이므로 호출하는 쪽(Service)이 반드시 넘긴다.
 * (기본값을 두면 집계를 빠뜨려도 0으로 나가므로 두지 않는다)
 */
fun Milestone.toResponse(totalTickets: Int, doneTickets: Int): MilestoneResponse {
    return MilestoneResponse(
        id = requireNotNull(id),
        projectId = projectId,
        title = title,
        description = description,
        startDate = startDate,
        dueDate = dueDate,
        status = status,
        updatedAt = updatedAt,
        totalTickets = totalTickets,
        doneTickets = doneTickets,
    )
}
