package com.pms.milestone

import com.pms.milestone.dto.ProjectMilestoneCount
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface MilestoneRepository : JpaRepository<Milestone, Long> {

    /**
     * 여러 프로젝트의 Milestone 개수를 일괄 조회
     *
     * @param projectIds 조회할 프로젝트 ID 목록
     * @return 프로젝트별 Milestone 개수
     */
    @Query(
        """
        SELECT new com.pms.milestone.dto.ProjectMilestoneCount(m.projectId, COUNT(m))
        FROM Milestone m
        WHERE m.projectId IN :projectIds
        GROUP BY m.projectId
    """
    )
    fun countByProjectIdIn(projectIds: List<Long>): List<ProjectMilestoneCount>

    fun findByProjectId(projectId: Long): List<Milestone>
}