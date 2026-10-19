package com.pms.label

import org.springframework.data.jpa.repository.JpaRepository

interface LabelRepository : JpaRepository<Label, Long> {

    fun existsByName(name: String): Boolean

    fun existsByNameAndIdNot(name: String, id: Long): Boolean
}
