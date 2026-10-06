package com.pms.project.fixture

import com.pms.project.Project
import com.pms.project.ProjectStatus
import com.pms.project.dto.CreateProjectRequest
import com.pms.project.dto.UpdateProjectRequest
import java.time.Instant
import java.time.LocalDate

/**
 * Project 테스트용 Fixture
 */
object ProjectFixture {

    /**
     * 기본 Project 엔티티 생성
     */
    fun create(
        id: Long? = 1L,
        name: String = "테스트 프로젝트",
        startDate: LocalDate? = LocalDate.of(2024, 1, 1),
        dueDate: LocalDate? = LocalDate.of(2024, 12, 31),
        description: String? = "프로젝트 설명",
        status: ProjectStatus = ProjectStatus.PLANNING,
        repoUrl: String? = "https://github.com/user/repo",
        repoOwner: String? = "user",
        repoName: String? = "repo"
    ): Project {
        return Project(
            id = id,
            name = name,
            startDate = startDate,
            dueDate = dueDate,
            description = description,
            status = status,
            repoUrl = repoUrl,
            repoOwner = repoOwner,
            repoName = repoName
        ).withTimestamps()
    }

    /**
     * CreateProjectRequest 생성
     */
    fun createRequest(
        name: String = "새 프로젝트",
        startDate: LocalDate? = LocalDate.of(2024, 1, 1),
        dueDate: LocalDate? = LocalDate.of(2024, 12, 31),
        description: String? = "프로젝트 설명",
        status: ProjectStatus? = ProjectStatus.PLANNING,
        repoUrl: String? = null,
        repoOwner: String? = null,
        repoName: String? = null
    ): CreateProjectRequest {
        return CreateProjectRequest(
            name = name,
            startDate = startDate,
            dueDate = dueDate,
            description = description,
            status = status,
            repoUrl = repoUrl,
            repoOwner = repoOwner,
            repoName = repoName
        )
    }

    /**
     * UpdateProjectRequest 생성
     */
    fun updateRequest(
        name: String = "수정된 프로젝트",
        startDate: LocalDate? = LocalDate.of(2024, 2, 1),
        dueDate: LocalDate? = LocalDate.of(2024, 11, 30),
        description: String? = "수정된 설명",
        status: ProjectStatus = ProjectStatus.ACTIVE,
        repoUrl: String? = "https://github.com/updated/repo",
        repoOwner: String? = "updated",
        repoName: String? = "repo"
    ): UpdateProjectRequest {
        return UpdateProjectRequest(
            name = name,
            startDate = startDate,
            dueDate = dueDate,
            description = description,
            status = status,
            repoUrl = repoUrl,
            repoOwner = repoOwner,
            repoName = repoName
        )
    }

    /**
     * 타임스탬프가 설정된 Project 반환 (리플렉션 사용)
     */
    private fun Project.withTimestamps(): Project = apply {
        val baseEntityClass = this::class.java.superclass.superclass
        baseEntityClass.getDeclaredField("createdAt").apply {
            isAccessible = true
            set(this@withTimestamps, Instant.now())
        }
        baseEntityClass.getDeclaredField("updatedAt").apply {
            isAccessible = true
            set(this@withTimestamps, Instant.now())
        }
    }
}
