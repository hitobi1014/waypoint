package com.pms.milestone.fixture

import com.pms.milestone.Milestone
import com.pms.milestone.MilestoneStatus
import java.time.Instant
import java.time.LocalDate

object MilestoneFixture {

    fun create(
        id: Long? = 1L,
        projectId: Long = 1L,
        title: String = "테스트 마일스톤",
        description: String? = "마일스톤 설명",
        startDate: LocalDate? = LocalDate.of(2024, 1, 1),
        dueDate: LocalDate? = LocalDate.of(2024, 12, 31),
        status: MilestoneStatus = MilestoneStatus.PLANNED
    ): Milestone {
        return Milestone(
            id = id,
            projectId = projectId,
            title = title,
            description = description,
            startDate = startDate,
            dueDate = dueDate,
            status = status
        ).withTimestamps()
    }

    private fun Milestone.withTimestamps(): Milestone = apply {
        // Milestone -> SoftDeletableEntity -> BaseEntity
        val softDeletableClass = this::class.java.superclass // SoftDeletableEntity
        val baseEntityClass = softDeletableClass.superclass // BaseEntity

        baseEntityClass.getDeclaredField("createdAt").apply {
            isAccessible = true
            set(this@withTimestamps, Instant.now())
        }
        baseEntityClass.getDeclaredField("updatedAt").apply {
            isAccessible = true
            set(this@withTimestamps, Instant.now())
        }
    }
}
