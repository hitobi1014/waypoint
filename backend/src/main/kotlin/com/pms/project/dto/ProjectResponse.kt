package com.pms.project.dto

import com.pms.project.Project
import com.pms.project.ProjectStatus
import java.time.Instant
import java.time.LocalDate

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