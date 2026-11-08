package com.pms.label

import com.pms.common.dto.ApiResponse
import com.pms.label.dto.CreateLabelRequest
import com.pms.label.dto.LabelResponse
import com.pms.label.dto.UpdateLabelRequest
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/labels")
class LabelController(
    private val labelService: LabelService,
) {

    @GetMapping
    fun getLabels(): ResponseEntity<ApiResponse<List<LabelResponse>>> {
        return ResponseEntity.ok(ApiResponse.success(labelService.getLabels()))
    }

    @PostMapping
    fun createLabel(@Valid @RequestBody request: CreateLabelRequest): ResponseEntity<ApiResponse<LabelResponse>> {
        val response = labelService.createLabel(request)
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success(response))
    }

    @PatchMapping("/{id}")
    fun updateLabel(
        @PathVariable id: Long,
        @Valid @RequestBody request: UpdateLabelRequest,
    ): ResponseEntity<ApiResponse<LabelResponse>> {
        val response = labelService.updateLabel(id, request)
        return ResponseEntity.ok(ApiResponse.success(response))
    }

    @DeleteMapping("/{id}")
    fun deleteLabel(@PathVariable id: Long): ResponseEntity<ApiResponse<Unit>> {
        labelService.deleteLabel(id)
        return ResponseEntity.noContent().build()
    }
}
