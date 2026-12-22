import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators.js';
import type { UserPrincipal } from '../auth/user-principal.js';
import { ValidationMessages } from '../common/constant/validation-limits.js';
import {
  BooleanParamPipe,
  IntParamPipe,
  OptionalDateParamPipe,
  OptionalPositiveIntPipe,
} from '../common/validation/param.pipes.js';
import type { TicketListResponse, TicketResponse } from './dto/ticket.response.js';
import {
  createTicketSchema,
  updateDueDateSchema,
  updateTicketSchema,
  updateTicketStatusSchema,
  type CreateTicketRequest,
  type UpdateDueDateRequest,
  type UpdateTicketRequest,
  type UpdateTicketStatusRequest,
} from './dto/ticket.schema.js';
import { TicketService } from './ticket.service.js';

const ticketId = () => new IntParamPipe(ValidationMessages.TICKET_ID_POSITIVE);

@ApiTags('tickets')
@Controller('api/tickets')
export class TicketController {
  constructor(private readonly tickets: TicketService) {}

  @Post()
  create(
    @Body({ schema: createTicketSchema }) request: CreateTicketRequest,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<TicketResponse> {
    return this.tickets.createTicket(request, principal.userId);
  }

  @Get()
  list(
    @Query('projectId', new OptionalPositiveIntPipe(ValidationMessages.PROJECT_ID_POSITIVE))
    projectId: number | undefined,
    @Query('dueDateFrom', new OptionalDateParamPipe()) dueDateFrom: string | undefined,
    @Query('dueDateTo', new OptionalDateParamPipe()) dueDateTo: string | undefined,
    @Query('includeSubtasks', new BooleanParamPipe(false)) includeSubtasks: boolean,
  ): Promise<TicketListResponse[]> {
    return this.tickets.getTickets({ projectId, dueDateFrom, dueDateTo, includeSubtasks });
  }

  @Get(':ticketId')
  get(@Param('ticketId', ticketId()) id: number): Promise<TicketResponse> {
    return this.tickets.getTicket(id);
  }

  @Patch(':ticketId')
  update(
    @Param('ticketId', ticketId()) id: number,
    @Body({ schema: updateTicketSchema }) request: UpdateTicketRequest,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<TicketResponse> {
    return this.tickets.updateTicket(id, request, principal.userId);
  }

  @Patch(':ticketId/status')
  @HttpCode(204)
  updateStatus(
    @Param('ticketId', ticketId()) id: number,
    @Body({ schema: updateTicketStatusSchema }) request: UpdateTicketStatusRequest,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<void> {
    return this.tickets.updateTicketStatus(id, request, principal.userId);
  }

  @Patch(':ticketId/due-date')
  @HttpCode(204)
  updateDueDate(
    @Param('ticketId', ticketId()) id: number,
    @Body({ schema: updateDueDateSchema }) request: UpdateDueDateRequest,
  ): Promise<void> {
    return this.tickets.updateTicketDueDate(id, request);
  }

  @Delete(':ticketId')
  @HttpCode(204)
  remove(@Param('ticketId', ticketId()) id: number): Promise<void> {
    return this.tickets.deleteTicket(id);
  }
}
