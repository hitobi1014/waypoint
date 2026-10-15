package com.pms.milestone

import com.pms.common.dto.ApiResponse
import com.pms.milestone.dto.MilestoneResponse
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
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
}