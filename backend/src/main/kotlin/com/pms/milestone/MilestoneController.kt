package com.pms.milestone

import com.pms.auth.security.UserPrincipal
import com.pms.common.dto.ApiResponse
import com.pms.milestone.dto.CreateMilestoneRequest
import com.pms.milestone.dto.MilestoneResponse
import com.pms.milestone.dto.UpdateMilestoneRequest
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/milestones")
class MilestoneController(
    private val milestoneService: MilestoneService,
) {

    @GetMapping
    fun getMilestones(@RequestParam projectId: Long): ResponseEntity<ApiResponse<List<MilestoneResponse>>> {
        val milestones = milestoneService.getMilestones(projectId)
        return ResponseEntity.ok(ApiResponse.success(milestones))
    }

    @PostMapping
    fun createMilestone(@Valid @RequestBody request: CreateMilestoneRequest): ResponseEntity<ApiResponse<MilestoneResponse>> {
        val response = milestoneService.createMilestone(request)
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success(response))
    }

    @PatchMapping("/{id}")
    fun updateMilestone(
        @PathVariable id: Long,
        @Valid @RequestBody request: UpdateMilestoneRequest,
        @AuthenticationPrincipal principal: UserPrincipal,
    ): ResponseEntity<ApiResponse<MilestoneResponse>> {
        val response = milestoneService.updateMilestone(id, request, principal.userId)
        return ResponseEntity.ok(ApiResponse.success(response))
    }

    @DeleteMapping("/{id}")
    fun deleteMilestone(
        @PathVariable id: Long,
    ): ResponseEntity<ApiResponse<Void>> {
        milestoneService.deleteMilestone(id)
        return ResponseEntity.noContent().build()
    }
}