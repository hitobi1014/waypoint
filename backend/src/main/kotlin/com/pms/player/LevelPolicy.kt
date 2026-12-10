package com.pms.player

/**
 * 누적 EXP로 레벨을 계산한다. 레벨 L에서 다음 레벨까지 `100 + (L - 1) * 50`.
 */
object LevelPolicy {

    const val FIRST_LEVEL = 1

    private const val FIRST_STEP = 100
    private const val STEP_INCREMENT = 50

    data class Progress(
        val level: Int,
        /** 현재 레벨에서 쌓인 EXP */
        val expIntoLevel: Int,
        /** 현재 레벨에서 다음 레벨까지 필요한 전체 EXP */
        val expToNextLevel: Int,
    )

    fun progressOf(totalExp: Int): Progress {
        var level = FIRST_LEVEL
        var remaining = totalExp
        var step = FIRST_STEP
        while (remaining >= step) {
            remaining -= step
            step += STEP_INCREMENT
            level++
        }
        return Progress(level, remaining, step)
    }
}
