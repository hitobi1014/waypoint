package com.pms.project

import com.pms.common.entity.BaseEntity
import jakarta.persistence.*
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.type.SqlTypes

@Entity
@Table(name = "project_meta")
class ProjectMeta(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(name = "project_id", nullable = false, unique = true)
    val projectId: Long,

    @Column(name = "tech_stack", columnDefinition = "TEXT")
    var techStack: String? = null,

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    var links: Map<String, String>? = null,

    @Column(name = "ai_summary", columnDefinition = "TEXT")
    var aiSummary: String? = null
) : BaseEntity() {

    fun updateTechStack(techStack: String?) {
        this.techStack = techStack
    }

    fun updateLinks(links: Map<String, String>?) {
        this.links = links
    }

    fun updateAiSummary(aiSummary: String?) {
        this.aiSummary = aiSummary
    }
}