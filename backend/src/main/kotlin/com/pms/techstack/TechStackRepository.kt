package com.pms.techstack

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface TechStackRepository : JpaRepository<TechStack, Long> {

    fun findByProjectId(projectId: Long): List<TechStack>

    /** @param excludeId 수정 중인 자기 자신 (생성이면 존재하지 않는 0) */
    @Query(
        """
            SELECT COUNT(t) > 0
            FROM TechStack t
            WHERE t.projectId = :projectId AND LOWER(t.name) = LOWER(:name) AND t.id <> :excludeId
        """
    )
    fun existsName(projectId: Long, name: String, excludeId: Long): Boolean

    /**
     * 자동완성 후보: 삭제되지 않은 프로젝트의 항목 중 이름에 검색어가 들어 있고, 현재 프로젝트에는 없는 이름
     *
     * Project의 @SQLRestriction이 서브쿼리에도 적용되어 삭제된 프로젝트는 빠진다.
     *
     * @param keyword LIKE 특수문자를 '!'로 이스케이프한 검색어
     */
    @Query(
        """
            SELECT t
            FROM TechStack t
            WHERE LOWER(t.name) LIKE LOWER(CONCAT('%', :keyword, '%')) ESCAPE '!'
              AND EXISTS (SELECT 1 FROM Project p WHERE p.id = t.projectId)
              AND NOT EXISTS (
                  SELECT 1 FROM TechStack mine
                  WHERE mine.projectId = :projectId AND LOWER(mine.name) = LOWER(t.name)
              )
        """
    )
    fun findSuggestionCandidates(projectId: Long, keyword: String): List<TechStack>
}
