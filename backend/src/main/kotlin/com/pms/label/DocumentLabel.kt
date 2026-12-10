package com.pms.label

import jakarta.persistence.*

@Entity
@Table(name = "document_labels")
@IdClass(DocumentLabelId::class)
class DocumentLabel(
    @Id
    @Column(name = "document_id")
    val documentId: Long,

    @Id
    @Column(name = "label_id")
    val labelId: Long,
)
