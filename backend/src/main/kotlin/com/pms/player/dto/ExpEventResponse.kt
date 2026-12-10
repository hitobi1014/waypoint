package com.pms.player.dto

import com.pms.player.ExpEvent
import com.pms.player.ExpSourceType
import java.time.Instant

data class ExpEventResponse(
    val id: Long,
    val sourceType: ExpSourceType,
    val sourceId: Long,
    val title: String,
    val amount: Int,
    val awardedAt: Instant,
    val revokedAt: Instant?,
) {
    companion object {
        fun from(event: ExpEvent) = ExpEventResponse(
            id = requireNotNull(event.id),
            sourceType = event.sourceType,
            sourceId = event.sourceId,
            title = event.title,
            amount = event.amount,
            awardedAt = event.awardedAt,
            revokedAt = event.revokedAt,
        )
    }
}
