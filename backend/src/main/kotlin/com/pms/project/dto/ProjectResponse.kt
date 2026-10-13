package com.pms.project.dto

import com.pms.project.Project
import com.pms.project.ProjectStatus
import java.time.Instant
import java.time.LocalDate

data class ProjectListResponse(
    val id: Long,
    val name: String,
    val status: ProjectStatus,
    val updatedAt: Instant,

    // 목록에서 보여줄 통계 정보
    val progress: Int, // 0-100
    val milestoneCount: Int,        // 총 마일스톤 수
    val ticketCount: Int,           // 총 티켓 수
) {
    companion object {
        /**
         * Project 엔티티를 ProjectListResponse로 변환
         *
         * @param project Project 엔티티
         * @param milestoneCount Milestone 개수 (기본값 0)
         * @param ticketCount Ticket 개수 (기본값 0)
         * @param progress 진행률 (기본값 0)
         */
        fun from(
            project: Project,
            milestoneCount: Int = 0,
            ticketCount: Int = 0,
            progress: Int = 0
        ): ProjectListResponse {
            return ProjectListResponse(
                id = requireNotNull(project.id),
                name = project.name,
                status = project.status,
                updatedAt = project.updatedAt,
                progress = progress,
                milestoneCount = milestoneCount,
                ticketCount = ticketCount,
            )
        }
    }
}

data class ProjectResponse(
    val id: Long,
    val name: String,
    val startDate: LocalDate?,
    val dueDate: LocalDate?,
    val description: String?,
    val status: ProjectStatus,
    val repoUrl: String?,
    val repoOwner: String?,
    val repoName: String?,
    val createdAt: Instant?,
    val updatedAt: Instant?,
)

fun Project.toResponse(): ProjectResponse {
    val projectId = requireNotNull(id) { "프로젝트 id는 필수입니다" }
    return ProjectResponse(
        id = projectId,
        name = name,
        startDate = startDate,
        dueDate = dueDate,
        description = description,
        status = status,
        repoUrl = repoUrl,
        repoOwner = repoOwner,
        repoName = repoName,
        createdAt = createdAt,
        updatedAt = updatedAt,
    )
}

fun Project.toCreateResponse(): ProjectResponse {
    // 추후 프로젝트 생성시 해당 스펙만 변경될 수 있기에 별도 확장함수로 작성
    return ProjectResponse(
        id = requireNotNull(id),
        name = name,
        startDate = startDate,
        dueDate = dueDate,
        description = description,
        status = status,
        repoUrl = repoUrl,
        repoOwner = repoOwner,
        repoName = repoName,
        createdAt = createdAt,
        updatedAt = updatedAt,
    )
}