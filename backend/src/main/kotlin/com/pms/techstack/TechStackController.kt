package com.pms.techstack

import com.pms.common.constant.ValidationMessages
import com.pms.common.dto.ApiResponse
import com.pms.techstack.dto.CreateTechStackRequest
import com.pms.techstack.dto.TechStackResponse
import com.pms.techstack.dto.TechStackSuggestionResponse
import com.pms.techstack.dto.UpdateTechStackRequest
import jakarta.validation.Valid
import jakarta.validation.constraints.Positive
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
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
@RequestMapping("/api/tech-stacks")
class TechStackController(
    private val techStackService: TechStackService,
) {

    @GetMapping
    fun getTechStacks(
        @RequestParam @Positive(message = ValidationMessages.PROJECT_ID_POSITIVE) projectId: Long,
    ): ResponseEntity<ApiResponse<List<TechStackResponse>>> =
        ResponseEntity.ok(ApiResponse.success(techStackService.getTechStacks(projectId)))

    @GetMapping("/suggestions")
    fun getSuggestions(
        @RequestParam @Positive(message = ValidationMessages.PROJECT_ID_POSITIVE) projectId: Long,
        @RequestParam(defaultValue = "") query: String,
    ): ResponseEntity<ApiResponse<List<TechStackSuggestionResponse>>> =
        ResponseEntity.ok(ApiResponse.success(techStackService.getSuggestions(projectId, query)))

    @PostMapping
    fun createTechStack(
        @Valid @RequestBody request: CreateTechStackRequest,
    ): ResponseEntity<ApiResponse<TechStackResponse>> =
        ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success(techStackService.createTechStack(request)))

    @PatchMapping("/{id}")
    fun updateTechStack(
        @PathVariable id: Long,
        @Valid @RequestBody request: UpdateTechStackRequest,
    ): ResponseEntity<ApiResponse<TechStackResponse>> =
        ResponseEntity.ok(ApiResponse.success(techStackService.updateTechStack(id, request)))

    @DeleteMapping("/{id}")
    fun deleteTechStack(@PathVariable id: Long): ResponseEntity<ApiResponse<Unit>> {
        techStackService.deleteTechStack(id)
        return ResponseEntity.noContent().build()
    }
}
