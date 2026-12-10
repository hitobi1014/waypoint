package com.pms.common.constant

import java.time.ZoneId

/**
 * "오늘", 마감 판단, 완료 날짜의 기준 시간대. 서버 JVM 시간대(Render는 UTC)와 무관하게 고정한다.
 */
val SERVICE_ZONE: ZoneId = ZoneId.of("Asia/Seoul")
