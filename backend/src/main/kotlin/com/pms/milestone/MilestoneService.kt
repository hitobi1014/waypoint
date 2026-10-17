package com.pms.milestone

import com.pms.common.exception.EntityNotFoundException
import com.pms.milestone.dto.CreateMilestoneRequest
import com.pms.milestone.dto.MilestoneResponse
import com.pms.milestone.dto.toCreateResponse
import com.pms.milestone.dto.toResponse
import com.pms.project.ProjectRepository
import com.pms.project.ProjectService
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class MilestoneService(
    private val milestoneRepository: MilestoneRepository,
    private val projectRepository: ProjectRepository,
) {

    fun getMilestones(projectId: Long): List<MilestoneResponse> {
        // 1. 마일스톤 목록 조회 후 DTO 변환
        return milestoneRepository.findByProjectId(projectId)
            .map { it.toResponse() }
    }

    @Transactional
    fun createMilestone(request: CreateMilestoneRequest): MilestoneResponse {
        // 1. 프로젝트 있는지 확인
        if (!projectRepository.existsById(request.projectId)) {
            throw EntityNotFoundException.project(request.projectId)
        }
        // 2. 마일스톤 저장
        val savedMilestone = request.toEntity().let { milestoneRepository.save(it) }
        return savedMilestone.toCreateResponse()
    }

}