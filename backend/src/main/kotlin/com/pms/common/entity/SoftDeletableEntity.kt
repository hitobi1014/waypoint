package com.pms.common.entity

import jakarta.persistence.Column
import jakarta.persistence.MappedSuperclass
import java.time.Instant

@MappedSuperclass
abstract class SoftDeletableEntity : BaseEntity() {

    @Column(name = "deleted_at")
    var deletedAt: Instant? = null
        protected set
}