package com.pms.label

import org.springframework.data.jpa.repository.JpaRepository

interface DocumentLabelRepository : JpaRepository<DocumentLabel, DocumentLabelId> {
    fun findByDocumentId(documentId: Long): List<DocumentLabel>

    fun findByDocumentIdIn(documentIds: Collection<Long>): List<DocumentLabel>
}
