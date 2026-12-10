package com.pms.player

import com.pms.auth.security.UserPrincipal
import com.pms.common.dto.ApiResponse
import com.pms.player.dto.AchievementResponse
import com.pms.player.dto.AckAchievementsRequest
import com.pms.player.dto.AckLevelUpRequest
import com.pms.player.dto.AckQuestsRequest
import com.pms.player.dto.ActivityDayResponse
import com.pms.player.dto.ExpEventResponse
import com.pms.player.dto.PlayerStatsResponse
import com.pms.player.dto.UpdateEquipmentRequest
import com.pms.player.dto.UpdatePlayerSettingsRequest
import com.pms.player.dto.WeekRecordResponse
import com.pms.player.dto.WeeklyQuestsResponse
import jakarta.validation.Valid
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

/** 계정 ID는 항상 세션에서 얻는다. 요청 값으로 받지 않는다 */
@RestController
@RequestMapping("/api/player")
class PlayerController(
    private val playerService: PlayerService,
) {

    @GetMapping("/stats")
    fun getStats(@AuthenticationPrincipal principal: UserPrincipal): ApiResponse<PlayerStatsResponse> =
        ApiResponse.success(playerService.getStats(principal.userId))

    @GetMapping("/activity")
    fun getActivity(
        @RequestParam(defaultValue = "26")
        @Min(1, message = "weeks는 1 이상이어야 합니다")
        @Max(53, message = "weeks는 53 이하여야 합니다")
        weeks: Int,
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ApiResponse<List<ActivityDayResponse>> =
        ApiResponse.success(playerService.getActivity(principal.userId, weeks))

    @GetMapping("/exp-events")
    fun getExpEvents(
        @RequestParam(defaultValue = "20")
        @Min(1, message = "limit는 1 이상이어야 합니다")
        @Max(50, message = "limit는 50 이하여야 합니다")
        limit: Int,
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ApiResponse<List<ExpEventResponse>> =
        ApiResponse.success(playerService.getExpEvents(principal.userId, limit))

    @PostMapping("/level-up/ack")
    fun acknowledgeLevelUp(
        @Valid @RequestBody request: AckLevelUpRequest,
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ResponseEntity<Void> {
        playerService.acknowledgeLevelUp(principal.userId, request.level)
        return ResponseEntity.noContent().build()
    }

    @GetMapping("/achievements")
    fun getAchievements(
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ApiResponse<List<AchievementResponse>> =
        ApiResponse.success(playerService.getAchievements(principal.userId))

    @PostMapping("/achievements/ack")
    fun acknowledgeAchievements(
        @RequestBody request: AckAchievementsRequest,
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ResponseEntity<Void> {
        playerService.acknowledgeAchievements(principal.userId, request.codes)
        return ResponseEntity.noContent().build()
    }

    @PutMapping("/equipment")
    fun updateEquipment(
        @RequestBody request: UpdateEquipmentRequest,
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ApiResponse<PlayerStatsResponse> =
        ApiResponse.success(playerService.updateEquipment(principal.userId, request))

    @GetMapping("/quests")
    fun getQuests(@AuthenticationPrincipal principal: UserPrincipal): ApiResponse<WeeklyQuestsResponse> =
        ApiResponse.success(playerService.getQuests(principal.userId))

    @GetMapping("/weekly")
    fun getWeeklyRecords(
        @RequestParam(defaultValue = "4")
        @Min(1, message = "weeks는 1 이상이어야 합니다")
        @Max(12, message = "weeks는 12 이하여야 합니다")
        weeks: Int,
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ApiResponse<List<WeekRecordResponse>> =
        ApiResponse.success(playerService.getWeeklyRecords(principal.userId, weeks))

    @PostMapping("/quests/ack")
    fun acknowledgeQuests(
        @RequestBody request: AckQuestsRequest,
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ResponseEntity<Void> {
        playerService.acknowledgeQuests(principal.userId, request.ids)
        return ResponseEntity.noContent().build()
    }

    @PatchMapping("/settings")
    fun updateSettings(
        @Valid @RequestBody request: UpdatePlayerSettingsRequest,
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ApiResponse<PlayerStatsResponse> =
        ApiResponse.success(playerService.updateSettings(principal.userId, request))
}
