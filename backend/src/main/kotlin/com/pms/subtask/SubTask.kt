package com.pms.subtask

import com.pms.common.entity.BaseEntity
import jakarta.persistence.*

@Entity
@Table(name = "subtasks")
class SubTask(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(name = "ticket_id", nullable = false)
    val ticketId: Long,

    @Column(nullable = false)
    var title: String,

    @Column(name = "is_done", nullable = false)
    var isDone: Boolean = false,

    @Column(nullable = false)
    var position: Int = 0
) : BaseEntity() {

    fun updateTitle(title: String) {
        this.title = title
    }

    fun toggleDone() {
        this.isDone = !this.isDone
    }

    fun markAsDone() {
        this.isDone = true
    }

    fun markAsUndone() {
        this.isDone = false
    }

    fun updatePosition(position: Int) {
        this.position = position
    }
}