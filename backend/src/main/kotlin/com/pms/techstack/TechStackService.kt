package com.pms.techstack

import com.pms.common.exception.DuplicateResourceException
import com.pms.common.exception.EntityNotFoundException
import com.pms.project.ProjectRepository
import com.pms.techstack.dto.CreateTechStackRequest
import com.pms.techstack.dto.TechStackResponse
import com.pms.techstack.dto.TechStackSuggestionResponse
import com.pms.techstack.dto.UpdateTechStackRequest
import com.pms.techstack.dto.toResponse
import org.hibernate.exception.ConstraintViolationException
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class TechStackService(
    private val techStackRepository: TechStackRepository,
    private val projectRepository: ProjectRepository,
) {

    private companion object {
        const val NAME_UNIQUE_INDEX = "uk_project_tech_stacks_project_name"
        const val SUGGESTION_LIMIT = 10
    }

    /** 분류 선언 순서 → 등록 순. 분류를 문자열로 저장해 DB 정렬은 알파벳순이 되므로 여기서 정렬한다 */
    fun getTechStacks(projectId: Long): List<TechStackResponse> {
        validateProjectExists(projectId)
        return techStackRepository.findByProjectId(projectId)
            .sortedWith(compareBy<TechStack> { it.category }.thenBy { it.createdAt }.thenBy { it.id })
            .map { it.toResponse() }
    }

    @Transactional
    fun createTechStack(request: CreateTechStackRequest): TechStackResponse {
        validateProjectExists(request.projectId)
        validateNameAvailable(request.projectId, request.name, excludeId = 0)
        return save(request.toEntity()).toResponse()
    }

    @Transactional
    fun updateTechStack(id: Long, request: UpdateTechStackRequest): TechStackResponse {
        val techStack = findTechStack(id)
        // Entity를 바꾸기 전에 검사한다 (바꾼 뒤에 조회하면 auto flush로 제약 위반이 먼저 난다)
        validateNameAvailable(techStack.projectId, request.name, excludeId = id)

        techStack.update(request.category, request.name, request.version, request.description)
        return save(techStack).toResponse()
    }

    @Transactional
    fun deleteTechStack(id: Long) {
        techStackRepository.delete(findTechStack(id))
    }

    /**
     * 다른 프로젝트에서 쓴 이름 추천
     *
     * 대소문자만 다른 이름은 하나로 묶고, 가장 최근에 등록한 항목의 표기와 분류를 쓴다.
     */
    fun getSuggestions(projectId: Long, query: String): List<TechStackSuggestionResponse> {
        validateProjectExists(projectId)
        val keyword = query.trim()
        if (keyword.isEmpty()) return emptyList()

        return techStackRepository.findSuggestionCandidates(projectId, escapeLike(keyword))
            .groupBy { it.name.lowercase() }
            .toSortedMap()
            .values
            .take(SUGGESTION_LIMIT)
            .map { sameName ->
                val latest = sameName.maxWith(compareBy<TechStack> { it.createdAt }.thenBy { it.id })
                TechStackSuggestionResponse(latest.name, latest.category)
            }
    }

    /** `%`, `_`를 와일드카드가 아닌 글자로 검색한다. 이스케이프 문자 자신을 먼저 바꾼다 */
    private fun escapeLike(keyword: String) =
        keyword.replace("!", "!!").replace("%", "!%").replace("_", "!_")

    /**
     * 바로 flush해서 유니크 인덱스 위반을 이 안에서 409로 바꾼다.
     * 사전 검사를 함께 통과한 동시 요청이 여기에 걸린다 (그대로 두면 500).
     */
    private fun save(techStack: TechStack): TechStack {
        return try {
            techStackRepository.saveAndFlush(techStack)
        } catch (e: DataIntegrityViolationException) {
            val constraint = (e.cause as? ConstraintViolationException)?.constraintName
            if (constraint?.contains(NAME_UNIQUE_INDEX, ignoreCase = true) == true) {
                throw DuplicateResourceException.techStackName(techStack.name)
            }
            throw e
        }
    }

    /** 항목이 있고 프로젝트도 살아 있어야 한다 */
    private fun findTechStack(id: Long): TechStack {
        val techStack = techStackRepository.findByIdOrNull(id)
            ?: throw EntityNotFoundException.techStack(id)
        validateProjectExists(techStack.projectId)
        return techStack
    }

    private fun validateProjectExists(projectId: Long) {
        if (!projectRepository.existsById(projectId)) {
            throw EntityNotFoundException.project(projectId)
        }
    }

    private fun validateNameAvailable(projectId: Long, name: String, excludeId: Long) {
        if (techStackRepository.existsName(projectId, name, excludeId)) {
            throw DuplicateResourceException.techStackName(name)
        }
    }
}
