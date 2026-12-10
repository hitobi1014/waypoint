package com.pms.document.dto

import com.pms.common.constant.ValidationLimits.DOCUMENT_CONTENT_MAX_LENGTH
import com.pms.common.constant.ValidationLimits.DOCUMENT_TITLE_MAX_LENGTH
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size

/** 폼 전체 교체: milestoneId, labelIds가 null이면 연결을 해제한다 */
data class UpdateDocumentRequest(
    @field:NotBlank(message = "제목은 필수입니다.")
    @field:Size(max = DOCUMENT_TITLE_MAX_LENGTH, message = "제목은 ${DOCUMENT_TITLE_MAX_LENGTH}자를 초과할 수 없습니다.")
    val title: String,

    @field:Size(max = DOCUMENT_CONTENT_MAX_LENGTH, message = "본문은 ${DOCUMENT_CONTENT_MAX_LENGTH}자를 초과할 수 없습니다.")
    val content: String,

    val milestoneId: Long?,

    val labelIds: List<Long>?,

    // nullable로 받아 누락을 0으로 오해하지 않게 한다
    @field:NotNull(message = "version은 필수입니다.")
    val version: Long?,
)
