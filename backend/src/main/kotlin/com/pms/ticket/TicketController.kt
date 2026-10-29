package com.pms.ticket

import com.pms.common.dto.ApiResponse
import com.pms.ticket.dto.CreateTicketRequest
import com.pms.ticket.dto.TicketListResponse
import com.pms.ticket.dto.TicketResponse
import com.pms.ticket.dto.UpdateTicketRequest
import jakarta.validation.Valid
import jakarta.validation.constraints.Positive
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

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
    fun getTickets(@RequestParam(required = false) @Positive(message = "프로젝트ID는 1 이상이어야 합니다.") projectId: Long?): ResponseEntity<ApiResponse<List<TicketListResponse>>> {
        val response = ticketService.getTickets(projectId)
        return ResponseEntity.ok(ApiResponse.success(response))
    }

    @GetMapping("/{ticketId}")
    fun getTicket(@PathVariable @Positive(message = "티켓ID는 1 이상이어야 합니다.") ticketId: Long): ResponseEntity<ApiResponse<TicketResponse>> {
        val response = ticketService.getTicket(ticketId)
        return ResponseEntity.ok(ApiResponse.success(response))
    }

    @PatchMapping("/{ticketId}")
    fun updateTicket(
        @PathVariable @Positive(message = "티켓ID는 1 이상이어야 합니다.") ticketId: Long,
        @Valid @RequestBody updateTicketRequest: UpdateTicketRequest
    ): ResponseEntity<ApiResponse<TicketResponse>> {
        val response = ticketService.updateTicket(ticketId, updateTicketRequest)
        return ResponseEntity.ok(ApiResponse.success(response))
    }
}