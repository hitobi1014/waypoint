package com.pms.player.achievement

/** 업적이 세는 대상 */
enum class AchievementMetric {
    TICKET,
    STREAK,
    MILESTONE,
    ON_TIME,
    URGENT,
    PROJECT,
    DOCUMENT,
    WEEKEND,
    NIGHT,
}

/**
 * 업적 정의. 선언 순서가 도감의 순서다.
 * 상수 이름은 DB(user_achievements.code)에 저장되므로 바꾸거나 지우지 않는다.
 */
enum class Achievement(
    val displayName: String,
    val description: String,
    val metric: AchievementMetric,
    val target: Int,
    val reward: Reward,
    val hidden: Boolean = false,
) {
    FIRST_STEP("첫 발걸음", "티켓 1개 완료", AchievementMetric.TICKET, 1, Reward.Title("초보 모험가")),
    WORKER("일꾼", "티켓 10개 완료", AchievementMetric.TICKET, 10, Reward.Exp(50)),
    VETERAN("숙련 모험가", "티켓 50개 완료", AchievementMetric.TICKET, 50, Reward.Title("숙련 모험가")),
    HUNDRED("백전노장", "티켓 100개 완료", AchievementMetric.TICKET, 100, Reward.Item(ItemCode.GLASSES)),
    STREAK_5("불씨", "5일 연속 완료", AchievementMetric.STREAK, 5, Reward.Title("꾸준한 모험가")),
    STREAK_14("타오르는 불", "14일 연속 완료", AchievementMetric.STREAK, 14, Reward.Exp(150)),
    STREAK_30("꺼지지 않는 불", "30일 연속 완료", AchievementMetric.STREAK, 30, Reward.Item(ItemCode.HEADPHONE)),
    MILESTONE_1("첫 클리어", "마일스톤 1개 클리어", AchievementMetric.MILESTONE, 1, Reward.Exp(100)),
    MILESTONE_5("원정대장", "마일스톤 5개 클리어", AchievementMetric.MILESTONE, 5, Reward.Item(ItemCode.STAFF)),
    ON_TIME_20("마감 지킴이", "기한 내 20개 완료", AchievementMetric.ON_TIME, 20, Reward.Item(ItemCode.RIBBON)),
    URGENT_10("해결사", "URGENT 티켓 10개 완료", AchievementMetric.URGENT, 10, Reward.Item(ItemCode.SWORD)),
    PROJECT_1("첫 완주", "프로젝트 1개 완료", AchievementMetric.PROJECT, 1, Reward.Exp(100)),
    PROJECT_3("프로젝트 마스터", "프로젝트 3개 완료", AchievementMetric.PROJECT, 3, Reward.Title("완주자")),
    DOCUMENT_10("기록자", "문서 10개 작성", AchievementMetric.DOCUMENT, 10, Reward.Item(ItemCode.WIZARD_HAT)),
    WEEKEND_10("주말의 용사", "주말에 10개 완료", AchievementMetric.WEEKEND, 10, Reward.Title("주말의 용사"), hidden = true),
    NIGHT_OWL("올빼미", "0시~5시에 완료", AchievementMetric.NIGHT, 1, Reward.Title("올빼미"), hidden = true),
}
