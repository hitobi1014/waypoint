package com.pms.document

import com.pms.document.dto.DocumentSummary
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import java.time.Instant

interface DocumentRepository : JpaRepository<Document, Long> {

    /**
     * 프로젝트의 문서 목록 (본문 제외)
     *
     * 정렬: 고정 문서 먼저(고정한 순서), 나머지는 최근 수정 순
     */
    @Query(
        """
            SELECT new com.pms.document.dto.DocumentSummary(
                d.id, d.projectId, d.milestoneId, d.title, d.pinnedAt, d.updatedAt
            )
            FROM Document d
            WHERE d.projectId = :projectId AND (:milestoneId IS NULL OR d.milestoneId = :milestoneId)
            ORDER BY CASE WHEN d.pinnedAt IS NULL THEN 1 ELSE 0 END, d.pinnedAt ASC, d.updatedAt DESC, d.id DESC
        """
    )
    fun findSummaries(projectId: Long, milestoneId: Long?): List<DocumentSummary>

    fun countByProjectId(projectId: Long): Long

    /** 화면에서 볼 수 있는 문서 수. 삭제된 문서와 삭제된 프로젝트의 문서는 제외한다 */
    @Query("SELECT COUNT(d) FROM Document d WHERE EXISTS (SELECT 1 FROM Project p WHERE p.id = d.projectId)")
    fun countInActiveProjects(): Long

    /** [from] 이후에 작성한, 화면에서 볼 수 있는 문서의 작성 시각 */
    @Query(
        """
            SELECT d.createdAt FROM Document d
            WHERE d.createdAt >= :from AND EXISTS (SELECT 1 FROM Project p WHERE p.id = d.projectId)
        """
    )
    fun findCreatedTimesInActiveProjects(from: Instant): List<Instant>

    // ---------- 벌크 쿼리: JPA Auditing과 @Version을 거치지 않으므로 updated_at, version이 유지된다 ----------

    /** 이미 고정된 문서는 건드리지 않아 처음 고정한 시각이 남는다 */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Document d SET d.pinnedAt = :pinnedAt WHERE d.id = :id AND d.pinnedAt IS NULL")
    fun pin(id: Long, pinnedAt: Instant)

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Document d SET d.pinnedAt = NULL WHERE d.id = :id")
    fun unpin(id: Long)

    /** 삭제된 행은 @SQLRestriction 때문에 JPQL로 접근할 수 없으므로 네이티브 쿼리를 쓴다 */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE documents SET deleted_at = NULL WHERE id = :id AND deleted_at IS NOT NULL", nativeQuery = true)
    fun restoreById(id: Long)

    /** 마일스톤 연결 해제. 삭제된 문서도 함께 해제해야 복구했을 때 삭제된 마일스톤이 남지 않는다 */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE documents SET milestone_id = NULL WHERE milestone_id = :milestoneId", nativeQuery = true)
    fun detachMilestone(milestoneId: Long)
}
