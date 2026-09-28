package com.pms.project.dto

import com.pms.project.Project
import com.pms.project.ProjectStatus
import java.time.LocalDate

data class ProjectListResponse(
    val id: Long,
    val name: String,
    val startDate: LocalDate?,
    val dueDate: LocalDate?,
    val status: ProjectStatus,
) {
    companion object {
        fun from(project: Project): ProjectListResponse {
            return ProjectListResponse(
                id = project.id!!,
                name = project.name,
                startDate = project.startDate,
                dueDate = project.dueDate,
                status = project.status,
            )
        }
    }
}
