package com.pms.player

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test

@DisplayName("레벨 계산")
class LevelPolicyTest {

    @Test
    @DisplayName("기록이 없으면 LV1, 다음까지 100")
    fun `first level`() {
        assertEquals(LevelPolicy.Progress(1, 0, 100), LevelPolicy.progressOf(0))
    }

    @Test
    @DisplayName("누적 확인값에서 레벨이 오르고, 1 모자라면 이전 레벨이다")
    fun `level boundaries`() {
        val thresholds = mapOf(2 to 100, 3 to 250, 5 to 700, 10 to 2700, 12 to 3850, 20 to 10450, 30 to 23200)

        thresholds.forEach { (level, total) ->
            assertEquals(LevelPolicy.Progress(level, 0, 100 + (level - 1) * 50), LevelPolicy.progressOf(total))
            assertEquals(level - 1, LevelPolicy.progressOf(total - 1).level)
        }
    }
}
