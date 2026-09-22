package com.pms.project

import com.pms.common.entity.SoftDeletableEntity
import jakarta.persistence.*
import org.hibernate.annotations.SQLDelete
import org.hibernate.annotations.SQLRestriction

@Entity
@Table(name = "projects")
@SQLDelete(sql = "UPDATE projects SET deleted_at = NOW() WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
class Project(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(nullable = false)
    var name: String,

    @Column(columnDefinition = "TEXT")
    var description: String? = null,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var status: ProjectStatus = ProjectStatus.PLANNING,

    @Column(name = "repo_url")
    var repoUrl: String? = null,

    @Column(name = "repo_owner")
    var repoOwner: String? = null,

    @Column(name = "repo_name")
    var repoName: String? = null
) : SoftDeletableEntity() {

    fun updateInfo(name: String, description: String?) {
        this.name = name
        this.description = description
    }

    fun changeStatus(newStatus: ProjectStatus) {
        this.status = newStatus
    }

    fun updateRepository(repoUrl: String?, repoOwner: String?, repoName: String?) {
        this.repoUrl = repoUrl
        this.repoOwner = repoOwner
        this.repoName = repoName
    }
}