package com.pms.auth.dto

data class GithubProfile(
    val id: Long,
    val login: String,
    val name: String?,
    val avatarUrl: String?,
) {
    companion object {
        /** 필수 값(id, login)이 없으면 null */
        fun from(attributes: Map<String, Any?>): GithubProfile? {
            val id = (attributes["id"] as? Number)?.toLong() ?: return null
            val login = attributes["login"] as? String ?: return null
            return GithubProfile(id, login, attributes["name"] as? String, attributes["avatar_url"] as? String)
        }
    }
}
