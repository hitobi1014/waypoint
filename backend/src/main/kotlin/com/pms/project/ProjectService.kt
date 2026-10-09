package com.pms.project

import com.pms.common.exception.EntityNotFoundException
import com.pms.project.dto.CreateProjectRequest
import com.pms.project.dto.ProjectListResponse
import com.pms.project.dto.ProjectResponse
import com.pms.project.dto.UpdateProjectRequest
import com.pms.project.dto.toCreateResponse
import com.pms.project.dto.toResponse
import org.springframework.data.repository.findByIdOrNull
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
        return savedProject.toCreateResponse()
    }

    /**
     * 프로젝트 목록 조회 (생성일 최신순)
     */
    fun getAllProjects(): List<ProjectListResponse> {
        return repository.findAllByOrderByCreatedAtDesc()
            .map { ProjectListResponse.from(it) }
    }

    fun getProjectById(id: Long): ProjectResponse {
        val project = repository.findByIdOrNull(id)
            ?: throw EntityNotFoundException(customMessage = "프로젝트를 찾을 수 없습니다. id=$id")

        return project.toResponse()
    }

    /**
     * 프로젝트 업데이트 (PATCH)
     *
     * 폼 전체 상태 업데이트 방식:
     * - 프론트엔드는 수정 폼의 모든 현재 값을 전송
     * - 백엔드는 받은 값으로 모든 필드 업데이트
     * - JPA 변경 감지(Dirty Checking)로 실제 변경된 컬럼만 UPDATE
     * - repository.save() 호출 불필요 (트랜잭션 커밋 시 자동 반영)
     */
    @Transactional
    fun updateProject(id: Long, request: UpdateProjectRequest): ProjectResponse {
        val project = repository.findByIdOrNull(id)
            ?: throw EntityNotFoundException(customMessage = "프로젝트를 찾을 수 없습니다. id=$id")

        // 도메인 메서드로 상태 변경
        project.updateInfo(request.name, request.description)
        project.updateDates(request.startDate, request.dueDate)
        project.changeStatus(request.status)
        project.updateRepository(request.repoUrl, request.repoOwner, request.repoName)

        return project.toResponse()
    }

    @Transactional
    fun deleteProject(id: Long) {
        val project = repository.findByIdOrNull(id)
            ?: throw EntityNotFoundException(customMessage = "프로젝트를 찾을 수 없습니다. id=$id")
        repository.delete(project)
    }
}