import { Body, Controller, Get, HttpCode, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators.js';
import type { UserPrincipal } from '../auth/user-principal.js';
import { RangedIntPipe } from '../common/validation/param.pipes.js';
import type { WeeklyQuestsResponse } from './dto/quest.response.js';
import type { WeekRecord } from './weekly-records.js';
import type { AchievementResponse } from './dto/achievement.response.js';
import type { ActivityDayResponse, ExpEventResponse, PlayerStatsResponse } from './dto/player.response.js';
import {
  ackAchievementsSchema,
  ackQuestsSchema,
  type AckQuestsRequest,
  ackLevelUpSchema,
  updateEquipmentSchema,
  updatePlayerSettingsSchema,
  type AckAchievementsRequest,
  type AckLevelUpRequest,
  type UpdateEquipmentRequest,
  type UpdatePlayerSettingsRequest,
} from './dto/player.schema.js';
import { PlayerService } from './player.service.js';

/** 계정 ID 는 항상 세션에서 얻는다. 요청 값으로 받지 않는다 */
@ApiTags('player')
@Controller('api/player')
export class PlayerController {
  constructor(private readonly player: PlayerService) {}

  @Get('stats')
  stats(@CurrentUser() principal: UserPrincipal): Promise<PlayerStatsResponse> {
    return this.player.getStats(principal.userId);
  }

  @Get('activity')
  activity(
    @Query('weeks', new RangedIntPipe(26, { min: 1, max: 53 })) weeks: number,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<ActivityDayResponse[]> {
    return this.player.getActivity(principal.userId, weeks);
  }

  @Get('exp-events')
  expEvents(
    @Query('limit', new RangedIntPipe(20, { min: 1, max: 50 })) limit: number,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<ExpEventResponse[]> {
    return this.player.getExpEvents(principal.userId, limit);
  }

  @Post('level-up/ack')
  @HttpCode(204)
  acknowledgeLevelUp(
    @Body({ schema: ackLevelUpSchema }) request: AckLevelUpRequest,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<void> {
    return this.player.acknowledgeLevelUp(principal.userId, request.level);
  }

  @Get('achievements')
  achievements(@CurrentUser() principal: UserPrincipal): Promise<AchievementResponse[]> {
    return this.player.getAchievements(principal.userId);
  }

  @Post('achievements/ack')
  @HttpCode(204)
  acknowledgeAchievements(
    @Body({ schema: ackAchievementsSchema }) request: AckAchievementsRequest,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<void> {
    return this.player.acknowledgeAchievements(principal.userId, request.codes);
  }

  @Get('quests')
  quests(@CurrentUser() principal: UserPrincipal): Promise<WeeklyQuestsResponse> {
    return this.player.getQuests(principal.userId);
  }

  @Get('weekly')
  weekly(
    @Query('weeks', new RangedIntPipe(4, { min: 1, max: 12 })) weeks: number,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<WeekRecord[]> {
    return this.player.getWeeklyRecords(principal.userId, weeks);
  }

  @Post('quests/ack')
  @HttpCode(204)
  acknowledgeQuests(
    @Body({ schema: ackQuestsSchema }) request: AckQuestsRequest,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<void> {
    return this.player.acknowledgeQuests(principal.userId, request.ids);
  }

  @Put('equipment')
  equipment(
    @Body({ schema: updateEquipmentSchema }) request: UpdateEquipmentRequest,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<PlayerStatsResponse> {
    return this.player.updateEquipment(principal.userId, request);
  }

  @Patch('settings')
  settings(
    @Body({ schema: updatePlayerSettingsSchema }) request: UpdatePlayerSettingsRequest,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<PlayerStatsResponse> {
    return this.player.updateSettings(principal.userId, request);
  }
}
