package com.pms.document.dto

import com.pms.common.constant.ValidationLimits.DOCUMENT_CONTENT_MAX_LENGTH
import com.pms.common.constant.ValidationLimits.DOCUMENT_TITLE_MAX_LENGTH
import com.pms.common.constant.ValidationMessages
import com.pms.document.Document
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.Size

data class CreateDocumentRequest(
    @field:Positive(message = ValidationMessages.PROJECT_ID_POSITIVE)
    val projectId: Long,

    @field:NotBlank(message = "제목은 필수입니다.")
    @field:Size(max = DOCUMENT_TITLE_MAX_LENGTH, message = "제목은 ${DOCUMENT_TITLE_MAX_LENGTH}자를 초과할 수 없습니다.")
    val title: String,

    @field:Size(max = DOCUMENT_CONTENT_MAX_LENGTH, message = "본문은 ${DOCUMENT_CONTENT_MAX_LENGTH}자를 초과할 수 없습니다.")
    val content: String,

    val milestoneId: Long?,

    val labelIds: List<Long>?,
) {
    fun toEntity() = Document(
        projectId = projectId,
        milestoneId = milestoneId,
        title = title,
        content = content,
    )
}
