package com.pms.label

import com.pms.common.exception.DuplicateResourceException
import com.pms.common.exception.EntityNotFoundException
import com.pms.label.dto.CreateLabelRequest
import com.pms.label.dto.LabelResponse
import com.pms.label.dto.UpdateLabelRequest
import com.pms.label.dto.toLabelResponse
import org.springframework.data.domain.Sort
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class LabelService(
    private val labelRepository: LabelRepository,
) {

    fun getLabels(): List<LabelResponse> {
        // 이름 오름차순으로 전체 라벨 조회
        return labelRepository.findAll(Sort.by(Sort.Direction.ASC, "name"))
            .map { it.toLabelResponse() }
    }

    @Transactional
    fun createLabel(request: CreateLabelRequest): LabelResponse {
        if (labelRepository.existsByName(request.name)) {
            throw DuplicateResourceException.labelName(request.name)
        }
        return labelRepository.save(request.toEntity()).toLabelResponse()
    }

    @Transactional
    fun updateLabel(id: Long, request: UpdateLabelRequest): LabelResponse {
        val label = labelRepository.findByIdOrNull(id)
            ?: throw EntityNotFoundException.label(id)
        // 자기 자신은 제외하고 이름 중복 확인
        if (labelRepository.existsByNameAndIdNot(request.name, id)) {
            throw DuplicateResourceException.labelName(request.name)
        }

        // 도메인 메서드로 상태 변경 (Dirty Checking으로 저장)
        label.updateInfo(request.name, request.color, request.description)
        return label.toLabelResponse()
    }

    @Transactional
    fun deleteLabel(id: Long) {
        val label = labelRepository.findByIdOrNull(id)
            ?: throw EntityNotFoundException.label(id)
        // hard delete (ticket_labels, document_labels는 FK ON DELETE CASCADE로 함께 제거)
        labelRepository.delete(label)
    }
}
