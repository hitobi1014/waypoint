package com.pms.player.dto

/** 업적·퀘스트의 진행률. current는 target 이하 */
data class ProgressResponse(
    val current: Int,
    val target: Int,
)
