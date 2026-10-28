package com.pms.ticket

import com.pms.common.dto.ApiResponse
import com.pms.ticket.dto.CreateTicketRequest
import com.pms.ticket.dto.TicketListResponse
import com.pms.ticket.dto.TicketResponse
import jakarta.validation.Valid
import jakarta.validation.constraints.Positive
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.validation.annotation.Validated
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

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
    fun getTickets(@RequestParam(required = false) @Validated @Positive projectId: Long?): ResponseEntity<ApiResponse<List<TicketListResponse>>> {
        val response = ticketService.getTickets(projectId)
        return ResponseEntity.ok(ApiResponse.success(response))
    }
}