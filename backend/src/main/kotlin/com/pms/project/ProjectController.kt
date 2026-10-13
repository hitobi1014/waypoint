package com.pms.project

import com.pms.common.dto.ApiResponse
import com.pms.project.dto.CreateProjectRequest
import com.pms.project.dto.ProjectDetailResponse
import com.pms.project.dto.ProjectListResponse
import com.pms.project.dto.ProjectResponse
import com.pms.project.dto.UpdateProjectRequest
import jakarta.validation.Valid
import jakarta.validation.constraints.NotNull
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/projects")
class ProjectController(
    private val projectService: ProjectService
) {

    @PostMapping
    fun createProject(@Valid @RequestBody request: CreateProjectRequest): ResponseEntity<ApiResponse<ProjectResponse>> {
        val response = projectService.createProject(request)
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success(response))
    }

    @GetMapping
    fun getProjects(): ResponseEntity<ApiResponse<List<ProjectListResponse>>> {
        val projects = projectService.getAllProjects()
        return ResponseEntity.ok(ApiResponse.success(projects))
    }

    @GetMapping("/{id}")
    fun getProject(@PathVariable id: Long): ResponseEntity<ApiResponse<ProjectDetailResponse>> {
        val project = projectService.getProjectById(id)
        return ResponseEntity.ok(ApiResponse.success(project))
    }

    @PatchMapping("/{id}")
    fun updateProject(
        @PathVariable id: Long,
        @Valid @RequestBody request: UpdateProjectRequest
    ): ResponseEntity<ApiResponse<ProjectResponse>> {
        val response = projectService.updateProject(id, request)
        return ResponseEntity.ok(ApiResponse.success(response))
    }

    @DeleteMapping("/{id}")
    fun deleteProject(@PathVariable id: Long): ResponseEntity<ApiResponse<Unit>> {
        projectService.deleteProject(id)
        return ResponseEntity.noContent().build()
    }
}