package com.pms.milestone

import com.pms.milestone.dto.ProjectMilestoneCount
import jakarta.persistence.LockModeType
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Lock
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

    /**
     * 마일스톤 행을 잠그고 조회한다. 상태를 바꾸는 트랜잭션에서 첫 조회로 써야 한다.
     * @SQLRestriction이 함께 적용되어 삭제된 마일스톤은 조회되지 않는다.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM Milestone m WHERE m.id = :id")
    fun findByIdForUpdate(id: Long): Milestone?
}