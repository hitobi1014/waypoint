package com.pms.label

import java.io.Serializable

data class DocumentLabelId(
    val documentId: Long = 0,
    val labelId: Long = 0,
) : Serializable
