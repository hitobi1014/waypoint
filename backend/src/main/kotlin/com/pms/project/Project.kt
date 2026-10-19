package com.pms.project

import com.pms.common.entity.SoftDeletableEntity
import com.pms.common.exception.InvalidInputException
import jakarta.persistence.*
import org.hibernate.annotations.SQLDelete
import org.hibernate.annotations.SQLRestriction
import java.time.LocalDate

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

    @Column(name = "start_date")
    var startDate: LocalDate? = null,

    @Column(name = "due_date")
    var dueDate: LocalDate? = null,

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

    fun updateDates(startDate: LocalDate?, dueDate: LocalDate?) {
        if (startDate != null && dueDate != null && startDate.isAfter(dueDate)) {
            throw InvalidInputException("시작일은 종료일보다 이전이어야 합니다")
        }
        this.startDate = startDate
        this.dueDate = dueDate
    }

    /**
     * 주어진 날짜들이 프로젝트 기간 안에 있는지 검증 (프로젝트 시작일/종료일이 없으면 해당 경계는 검증하지 않음)
     */
    fun validateWithinPeriod(vararg dates: LocalDate?) {
        dates.filterNotNull().forEach { date ->
            if (startDate != null && date.isBefore(startDate) || dueDate != null && date.isAfter(dueDate)) {
                throw InvalidInputException("마일스톤 기간은 프로젝트 기간($startDate ~ $dueDate) 안에 있어야 합니다")
            }
        }
    }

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