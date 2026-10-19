package com.pms.milestone

import com.pms.common.exception.EntityNotFoundException
import com.pms.milestone.dto.CreateMilestoneRequest
import com.pms.milestone.dto.MilestoneResponse
import com.pms.milestone.dto.UpdateMilestoneRequest
import com.pms.milestone.dto.toCreateResponse
import com.pms.milestone.dto.toResponse
import com.pms.project.ProjectRepository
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
        // 1. 프로젝트 조회 및 기간 검증
        val project = projectRepository.findByIdOrNull(request.projectId)
            ?: throw EntityNotFoundException.project(request.projectId)
        project.validateWithinPeriod(request.startDate, request.dueDate)

        // 2. 마일스톤 저장
        val savedMilestone = milestoneRepository.save(request.toEntity())
        return savedMilestone.toCreateResponse()
    }

    @Transactional
    fun updateMilestone(id: Long, request: UpdateMilestoneRequest): MilestoneResponse {
        val milestone = milestoneRepository.findByIdOrNull(id)
            ?: throw EntityNotFoundException.milestone(id)
        val project = projectRepository.findByIdOrNull(milestone.projectId)
            ?: throw EntityNotFoundException.project(milestone.projectId)
        project.validateWithinPeriod(request.startDate, request.dueDate)

        // 도메인 메서드로 상태 변경 (Dirty Checking으로 저장)
        milestone.updateInfo(request.title, request.description)
        milestone.updateDates(request.startDate, request.dueDate)
        milestone.changeStatus(request.status)

        return milestone.toResponse()
    }

    @Transactional
    fun deleteMilestone(id: Long) {
        val milestone = milestoneRepository.findByIdOrNull(id) ?: throw EntityNotFoundException.milestone(id)
        milestoneRepository.delete(milestone)
    }
    
}