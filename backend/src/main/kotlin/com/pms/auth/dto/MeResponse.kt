package com.pms.auth.dto

import com.pms.auth.entity.AuthProvider
import com.pms.auth.entity.User

data class MeResponse(
    val id: Long,
    val username: String,
    val name: String?,
    val avatarUrl: String?,
    val provider: AuthProvider,
) {
    companion object {
        fun from(user: User) = MeResponse(
            id = requireNotNull(user.id),
            username = user.username,
            name = user.name,
            avatarUrl = user.avatarUrl,
            provider = user.provider,
        )
    }
}
