package com.pms.document

import com.pms.common.constant.ValidationMessages
import com.pms.common.dto.ApiResponse
import com.pms.document.dto.CreateDocumentRequest
import com.pms.document.dto.DocumentListResponse
import com.pms.document.dto.DocumentResponse
import com.pms.document.dto.UpdateDocumentRequest
import jakarta.validation.Valid
import jakarta.validation.constraints.Positive
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/documents")
class DocumentController(
    private val documentService: DocumentService,
) {

    @GetMapping
    fun getDocuments(
        @RequestParam @Positive(message = ValidationMessages.PROJECT_ID_POSITIVE) projectId: Long,
        @RequestParam(required = false) milestoneId: Long?,
    ): ResponseEntity<ApiResponse<List<DocumentListResponse>>> =
        ResponseEntity.ok(ApiResponse.success(documentService.getDocuments(projectId, milestoneId)))

    @GetMapping("/{id}")
    fun getDocument(@PathVariable id: Long): ResponseEntity<ApiResponse<DocumentResponse>> =
        ResponseEntity.ok(ApiResponse.success(documentService.getDocument(id)))

    @PostMapping
    fun createDocument(
        @Valid @RequestBody request: CreateDocumentRequest,
    ): ResponseEntity<ApiResponse<DocumentResponse>> =
        ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success(documentService.createDocument(request)))

    @PatchMapping("/{id}")
    fun updateDocument(
        @PathVariable id: Long,
        @Valid @RequestBody request: UpdateDocumentRequest,
    ): ResponseEntity<ApiResponse<DocumentResponse>> =
        ResponseEntity.ok(ApiResponse.success(documentService.updateDocument(id, request)))

    @PutMapping("/{id}/pin")
    fun pinDocument(@PathVariable id: Long): ResponseEntity<ApiResponse<DocumentResponse>> =
        ResponseEntity.ok(ApiResponse.success(documentService.pinDocument(id)))

    @DeleteMapping("/{id}/pin")
    fun unpinDocument(@PathVariable id: Long): ResponseEntity<ApiResponse<DocumentResponse>> =
        ResponseEntity.ok(ApiResponse.success(documentService.unpinDocument(id)))

    @DeleteMapping("/{id}")
    fun deleteDocument(@PathVariable id: Long): ResponseEntity<ApiResponse<Unit>> {
        documentService.deleteDocument(id)
        return ResponseEntity.noContent().build()
    }

    @PatchMapping("/{id}/restore")
    fun restoreDocument(@PathVariable id: Long): ResponseEntity<ApiResponse<DocumentResponse>> =
        ResponseEntity.ok(ApiResponse.success(documentService.restoreDocument(id)))
}
