package com.pms.document

import com.pms.common.exception.BusinessException
import com.pms.common.exception.EntityNotFoundException
import com.pms.common.exception.ErrorCode
import com.pms.common.exception.InvalidInputException
import com.pms.document.dto.CreateDocumentRequest
import com.pms.document.dto.DocumentListResponse
import com.pms.document.dto.DocumentResponse
import com.pms.document.dto.UpdateDocumentRequest
import com.pms.document.dto.toListResponse
import com.pms.document.dto.toResponse
import com.pms.label.DocumentLabel
import com.pms.label.DocumentLabelRepository
import com.pms.label.Label
import com.pms.label.LabelRepository
import com.pms.label.dto.toLabelResponse
import com.pms.milestone.MilestoneRepository
import com.pms.project.ProjectRepository
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant
import java.time.temporal.ChronoUnit

@Service
@Transactional(readOnly = true)
class DocumentService(
    private val documentRepository: DocumentRepository,
    private val documentLabelRepository: DocumentLabelRepository,
    private val labelRepository: LabelRepository,
    private val projectRepository: ProjectRepository,
    private val milestoneRepository: MilestoneRepository,
) {

    /**
     * 문서 목록 조회
     *
     * 쿼리 수: 프로젝트 확인, 문서, 문서-라벨, 라벨, 마일스톤 각 1번 (문서 수와 무관, N+1 없음)
     */
    fun getDocuments(projectId: Long, milestoneId: Long?): List<DocumentListResponse> {
        validateProjectExists(projectId)
        val documents = documentRepository.findSummaries(projectId, milestoneId)
        if (documents.isEmpty()) return emptyList()

        val labelIdsByDocumentId = documentLabelRepository.findByDocumentIdIn(documents.map { it.id })
            .groupBy({ it.documentId }, { it.labelId })
        val labelById = labelRepository.findAllById(labelIdsByDocumentId.values.flatten().distinct())
            .associateBy { it.id }
        val milestoneTitleById = milestoneRepository.findAllById(documents.mapNotNull { it.milestoneId }.distinct())
            .associate { it.id to it.title }

        return documents.map { document ->
            val labels = labelIdsByDocumentId[document.id].orEmpty().mapNotNull { labelById[it] }
            document.toListResponse(
                milestoneTitle = document.milestoneId?.let { milestoneTitleById[it] },
                labels = labels.toResponses(),
            )
        }
    }

    fun getDocument(id: Long): DocumentResponse {
        return toDetail(findDocument(id))
    }

    @Transactional
    fun createDocument(request: CreateDocumentRequest): DocumentResponse {
        validateProjectExists(request.projectId)
        request.milestoneId?.let { validateMilestone(it, request.projectId) }
        val labelIds = validatedLabelIds(request.labelIds)

        val document = documentRepository.save(request.toEntity())
        val documentId = requireNotNull(document.id)
        documentLabelRepository.saveAll(labelIds.map { DocumentLabel(documentId, it) })

        return toDetail(document)
    }

    /**
     * 문서 수정 (폼 전체 교체)
     *
     * 요청의 version이 현재와 다르면 409. 비교를 통과한 뒤 다른 저장이 끼어들면
     * flush에서 낙관적 락 예외가 나고, GlobalExceptionHandler가 같은 409로 바꾼다.
     */
    @Transactional
    fun updateDocument(id: Long, request: UpdateDocumentRequest): DocumentResponse {
        val document = findDocument(id)
        if (document.version != request.version) {
            throw BusinessException(ErrorCode.DOCUMENT_VERSION_CONFLICT)
        }
        request.milestoneId?.let { validateMilestone(it, document.projectId) }
        val labelIds = validatedLabelIds(request.labelIds)

        val current = documentLabelRepository.findByDocumentId(id)
        val currentIds = current.map { it.labelId }.toSet()
        val removed = current.filter { it.labelId !in labelIds }
        val added = labelIds.filter { it !in currentIds }
        val labelsChanged = removed.isNotEmpty() || added.isNotEmpty()
        document.update(request.title, request.content, request.milestoneId, labelsChanged)

        // 라벨 연결보다 문서를 먼저 반영한다.
        // - 문서 UPDATE가 version을 검사하며 행을 잠그므로, 동시에 들어온 저장은 라벨을 건드리기 전에 409가 된다
        //   (순서가 반대면 document_labels PK 중복으로 500이 난다)
        // - 응답에 새 version, updatedAt이 담긴다 (안 하면 다음 저장이 409가 된다)
        documentRepository.flush()
        documentLabelRepository.deleteAll(removed)
        documentLabelRepository.saveAll(added.map { DocumentLabel(id, it) })

        return toDetail(document)
    }

    @Transactional
    fun pinDocument(id: Long): DocumentResponse {
        findDocument(id)
        // DB(TIMESTAMPTZ) 정밀도에 맞춘다
        documentRepository.pin(id, Instant.now().truncatedTo(ChronoUnit.MICROS))
        return toDetail(findDocument(id))
    }

    @Transactional
    fun unpinDocument(id: Long): DocumentResponse {
        findDocument(id)
        documentRepository.unpin(id)
        return toDetail(findDocument(id))
    }

    /** soft delete. 라벨 연결은 남겨 두어 복구하면 되살아난다 */
    @Transactional
    fun deleteDocument(id: Long) {
        documentRepository.delete(findDocument(id))
    }

    /** 삭제되지 않은 문서를 복구해도 그대로 성공한다. 프로젝트가 삭제됐으면 404이며 복구는 롤백된다 */
    @Transactional
    fun restoreDocument(id: Long): DocumentResponse {
        documentRepository.restoreById(id)
        return toDetail(findDocument(id))
    }

    /** 삭제되지 않은 문서이고 프로젝트도 살아 있어야 한다 */
    private fun findDocument(id: Long): Document {
        val document = documentRepository.findByIdOrNull(id)
            ?: throw EntityNotFoundException.document(id)
        if (!projectRepository.existsById(document.projectId)) {
            throw EntityNotFoundException.document(id)
        }
        return document
    }

    private fun validateProjectExists(projectId: Long) {
        if (!projectRepository.existsById(projectId)) {
            throw EntityNotFoundException.project(projectId)
        }
    }

    private fun validateMilestone(milestoneId: Long, projectId: Long) {
        val milestone = milestoneRepository.findByIdOrNull(milestoneId)
        if (milestone == null || milestone.projectId != projectId) {
            throw InvalidInputException("같은 프로젝트의 마일스톤만 연결할 수 있습니다. 마일스톤 ID: $milestoneId")
        }
    }

    /** 중복을 제거하고, 없는 라벨이 있으면 404 */
    private fun validatedLabelIds(requested: List<Long>?): List<Long> {
        val ids = requested.orEmpty().distinct()
        val foundIds = labelRepository.findAllById(ids).map { it.id }.toSet()
        ids.firstOrNull { it !in foundIds }?.let { throw EntityNotFoundException.label(it) }
        return ids
    }

    private fun toDetail(document: Document): DocumentResponse {
        val labelIds = documentLabelRepository.findByDocumentId(requireNotNull(document.id)).map { it.labelId }
        val labels = labelRepository.findAllById(labelIds)
        val milestone = document.milestoneId?.let { milestoneRepository.findByIdOrNull(it) }
        return document.toResponse(milestone?.title, labels.toResponses())
    }

    private fun Iterable<Label>.toResponses() = sortedBy { it.name }.map { it.toLabelResponse() }
}
