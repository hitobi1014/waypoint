package com.pms.ticket

import com.pms.common.dto.ApiResponse
import com.pms.common.constant.ValidationMessages.PROJECT_ID_POSITIVE
import com.pms.common.constant.ValidationMessages.TICKET_ID_POSITIVE
import com.pms.ticket.dto.CreateTicketRequest
import com.pms.ticket.dto.TicketListResponse
import com.pms.ticket.dto.TicketResponse
import com.pms.ticket.dto.UpdateTicketRequest
import com.pms.ticket.dto.UpdateTicketStatusRequest
import com.pms.ticket.dto.request.UpdateDueDateRequest
import jakarta.validation.Valid
import jakarta.validation.constraints.Positive
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import java.time.LocalDate

@RestController
@RequestMapping("/api/tickets")
class TicketController(
    private val ticketService: TicketService,
) {
    @PostMapping
    fun createTicket(@Valid @RequestBody createTicketRequest: CreateTicketRequest): ResponseEntity<ApiResponse<TicketResponse>> {
        val response = ticketService.createTicket(createTicketRequest)
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(response))
    }

    @GetMapping
    fun getTickets(
        @RequestParam(required = false) @Positive(message = PROJECT_ID_POSITIVE) projectId: Long?,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) dueDateFrom: LocalDate?,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) dueDateTo: LocalDate?,
        @RequestParam(defaultValue = "false") includeSubtasks: Boolean,
    ): ResponseEntity<ApiResponse<List<TicketListResponse>>> {
        val response = ticketService.getTickets(projectId, dueDateFrom, dueDateTo, includeSubtasks)
        return ResponseEntity.ok(ApiResponse.success(response))
    }

    @GetMapping("/{ticketId}")
    fun getTicket(@PathVariable @Positive(message = TICKET_ID_POSITIVE) ticketId: Long): ResponseEntity<ApiResponse<TicketResponse>> {
        val response = ticketService.getTicket(ticketId)
        return ResponseEntity.ok(ApiResponse.success(response))
    }

    @PatchMapping("/{ticketId}")
    fun updateTicket(
        @PathVariable @Positive(message = TICKET_ID_POSITIVE) ticketId: Long,
        @Valid @RequestBody updateTicketRequest: UpdateTicketRequest
    ): ResponseEntity<ApiResponse<TicketResponse>> {
        val response = ticketService.updateTicket(ticketId, updateTicketRequest)
        return ResponseEntity.ok(ApiResponse.success(response))
    }

    @PatchMapping("/{ticketId}/status")
    fun updateTicketStatus(
        @PathVariable @Positive(message = TICKET_ID_POSITIVE) ticketId: Long,
        @Valid @RequestBody request: UpdateTicketStatusRequest
    ): ResponseEntity<Void> {
        ticketService.updateTicketStatus(ticketId, request)
        return ResponseEntity.noContent().build()
    }

    @PatchMapping("/{ticketId}/due-date")
    fun updateTicketDueDate(
        @PathVariable @Positive(message = TICKET_ID_POSITIVE) ticketId: Long,
        @Valid @RequestBody request: UpdateDueDateRequest,
    ): ResponseEntity<Void> {
        ticketService.updateTicketDueDate(ticketId, request)
        return ResponseEntity.noContent().build()
    }

    @DeleteMapping("/{ticketId}")
    fun deleteTicket(@PathVariable @Positive(message = TICKET_ID_POSITIVE) ticketId: Long): ResponseEntity<Void> {
        ticketService.deleteTicket(ticketId)
        return ResponseEntity.noContent().build()
    }
}