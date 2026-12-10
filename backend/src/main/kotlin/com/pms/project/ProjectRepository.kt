package com.pms.project

import org.springframework.data.jpa.repository.JpaRepository

interface ProjectRepository : JpaRepository<Project, Long> {
    /**
     * 생성일 기준 최신순으로 전체 프로젝트 조회
     * @SQLRestriction으로 soft delete된 항목은 자동 제외됨
     */
    fun findAllByOrderByCreatedAtDesc(): List<Project>

    /** 삭제된 프로젝트는 @SQLRestriction으로 제외된다 */
    fun countByStatus(status: ProjectStatus): Long
}