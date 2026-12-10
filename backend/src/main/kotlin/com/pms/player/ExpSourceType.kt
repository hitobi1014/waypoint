package com.pms.player

/**
 * EXP를 준 대상의 종류. TICKET과 SUBTASK는 같은 tickets 테이블의 ID를 쓰지만,
 * parentTicketId는 생성 후 바뀌지 않으므로 한 티켓의 종류는 변하지 않는다.
 */
enum class ExpSourceType {
    TICKET,
    SUBTASK,
    MILESTONE,

    /** 업적 보상. sourceId는 user_achievements.id */
    ACHIEVEMENT,

    /** 주간 퀘스트 보상. sourceId는 user_quests.id */
    QUEST,
}
