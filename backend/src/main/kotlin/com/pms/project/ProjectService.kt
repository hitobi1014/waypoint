package com.pms.project

import com.pms.project.dto.CreateProjectRequest
import com.pms.project.dto.ProjectListResponse
import com.pms.project.dto.ProjectResponse
import com.pms.project.dto.toResponse
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class ProjectService(
    private val repository: ProjectRepository
) {

    @Transactional
    fun createProject(request: CreateProjectRequest): ProjectResponse {
        val savedProject = request.toEntity().let { repository.save(it) }
        return savedProject.toResponse()
    }

    /**
     * 프로젝트 목록 조회 (생성일 최신순)
     */
    fun getAllProjects(): List<ProjectListResponse> {
        return repository.findAllByOrderByCreatedAtDesc()
            .map { ProjectListResponse.from(it) }
    }
}