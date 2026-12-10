package com.pms.player.quest

/**
 * 주간 퀘스트 정의.
 * 상수 이름은 DB(user_quests.code)에 저장되므로 바꾸거나 지우지 않는다.
 */
enum class Quest(val displayName: String, val target: Int, val rewardExp: Int) {
    TICKET_5("티켓 5개 완료", 5, 50),
    ACTIVE_3_DAYS("서로 다른 3일에 완료", 3, 50),
    HIGH_2("HIGH 이상 티켓 2개 완료", 2, 60),
    ON_TIME_3("기한 내 3개 완료", 3, 40),
    SUBTASK_5("서브태스크 5개 완료", 5, 30),
    DOCUMENT_1("문서 1개 작성", 1, 30);

    companion object {
        /** 매주 나오는 퀘스트 */
        val FIXED = TICKET_5

        /** 주마다 2개씩 도는 순환 풀. 순서를 바꾸면 지난 주의 퀘스트가 달라진다 */
        val ROTATION = listOf(ACTIVE_3_DAYS, HIGH_2, ON_TIME_3, SUBTASK_5, DOCUMENT_1)
    }
}
