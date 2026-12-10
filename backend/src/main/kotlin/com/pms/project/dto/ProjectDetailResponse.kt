package com.pms.project.dto

import com.pms.milestone.MilestoneStatus
import com.pms.project.ProjectStatus
import com.pms.ticket.TicketStatus
import java.time.Instant
import java.time.LocalDate

data class ProjectDetailResponse(
    // 프로젝트 기본 정보
    val id: Long,
    val name: String,
    val description: String?,
    val status: ProjectStatus,
    val startDate: LocalDate?,
    val dueDate: LocalDate?,
    val repoUrl: String?,
    val repoOwner: String?,
    val repoName: String?,
    val createdAt: Instant,
    val updatedAt: Instant,

    // 통계 정보
    val statistics: ProjectStatistics,

    // 마일스톤 목록
    val milestones: List<MilestoneInDetail>,

    // 티켓 정보
    val ticketSummary: TicketSummary,
    val recentTickets: List<TicketInDetail>
)

data class ProjectStatistics(
    val progress: Int,              // 진행률 (0-100)
    val totalTickets: Int,          // 전체 티켓 수
    val doneTickets: Int,           // 완료된 티켓 수
    val totalMilestones: Int,       // 전체 마일스톤 수
    val totalDocuments: Int,        // 삭제되지 않은 문서 수
    val daysUntilDue: Int?          // 남은 일수 (null이면 마감일 없음)
)

data class MilestoneInDetail(
    val id: Long,
    val title: String,
    val status: MilestoneStatus,
    val startDate: LocalDate?,
    val dueDate: LocalDate?,
    val isOverdue: Boolean,         // 마감일 지났는지
    val totalTickets: Int,          // 해당 마일스톤의 전체 티켓 수
    val doneTickets: Int            // 해당 마일스톤의 완료 티켓 수
)

data class TicketSummary(
    val statusCounts: Map<TicketStatus, Int>,  // 상태별 티켓 개수
    val totalNonDoneTickets: Int                // DONE 제외한 티켓 총 개수 (더보기 표시용)
)

data class TicketInDetail(
    val id: Long,
    val title: String,
    val status: TicketStatus
)