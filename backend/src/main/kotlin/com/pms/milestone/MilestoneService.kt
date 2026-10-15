package com.pms.milestone

import com.pms.milestone.dto.MilestoneResponse
import com.pms.milestone.dto.toResponse
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class MilestoneService(
    private val milestoneRepository: MilestoneRepository,
) {

    fun getMilestones(projectId: Long): List<MilestoneResponse> {
        // 1. 마일스톤 목록 조회 후 DTO 변환
        return milestoneRepository.findByProjectId(projectId)
            .map { it.toResponse() }
    }
}