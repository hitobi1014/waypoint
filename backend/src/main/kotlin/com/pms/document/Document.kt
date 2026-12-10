package com.pms.document

import com.pms.common.entity.SoftDeletableEntity
import jakarta.persistence.*
import org.hibernate.annotations.SQLDelete
import org.hibernate.annotations.SQLRestriction
import java.time.Instant

/**
 * 프로젝트 문서 (마크다운 원문)
 *
 * `@Version`이 있는 Entity의 `@SQLDelete`에는 Hibernate가 id, version 두 값을 바인딩한다.
 */
@Entity
@Table(name = "documents")
@SQLDelete(sql = "UPDATE documents SET deleted_at = NOW() WHERE id = ? AND version = ?")
@SQLRestriction("deleted_at IS NULL")
class Document(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(name = "project_id", nullable = false, updatable = false)
    val projectId: Long,

    @Column(name = "milestone_id")
    var milestoneId: Long? = null,

    @Column(nullable = false, length = 200)
    var title: String,

    @Column(nullable = false, columnDefinition = "TEXT")
    var content: String,
) : SoftDeletableEntity() {

    @Version
    @Column(nullable = false)
    var version: Long = 0
        protected set

    // updatable = false: 수정 저장(전체 컬럼 UPDATE)이 그 사이에 바뀐 고정 상태를 덮어쓰지 않게 한다.
    // 고정/해제는 DocumentRepository의 벌크 쿼리로만 바꾼다 (updated_at, version 유지).
    @Column(name = "pinned_at", updatable = false)
    var pinnedAt: Instant? = null
        protected set

    /**
     * 문서 내용을 전체 교체한다. 바뀐 것이 없으면 아무것도 하지 않는다.
     *
     * 라벨은 연결 테이블에 있어 라벨만 바뀌면 Hibernate가 이 Entity를 UPDATE하지 않는다.
     * 그래서 updatedAt을 직접 바꿔 UPDATE를 만들고, version도 함께 올라가게 한다.
     *
     * @param labelsChanged 라벨 연결이 바뀌었는지 여부
     */
    fun update(title: String, content: String, milestoneId: Long?, labelsChanged: Boolean) {
        val changed = labelsChanged ||
            title != this.title ||
            content != this.content ||
            milestoneId != this.milestoneId
        if (!changed) return

        this.title = title
        this.content = content
        this.milestoneId = milestoneId
        this.updatedAt = Instant.now()
    }
}
