package com.pms.techstack

import com.pms.common.entity.BaseEntity
import jakarta.persistence.*

/**
 * 프로젝트에서 사용하는 기술
 *
 * 같은 프로젝트 안의 이름 중복(대소문자 무시)은 DB의 LOWER(name) 유니크 인덱스가 최종 보장한다.
 */
@Entity
@Table(name = "project_tech_stacks")
class TechStack(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(name = "project_id", nullable = false, updatable = false)
    val projectId: Long,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    var category: TechCategory,

    @Column(nullable = false, length = 100)
    var name: String,

    @Column(length = 50)
    var version: String? = null,

    @Column(length = 200)
    var description: String? = null,
) : BaseEntity() {

    fun update(category: TechCategory, name: String, version: String?, description: String?) {
        this.category = category
        this.name = name
        this.version = version
        this.description = description
    }
}
