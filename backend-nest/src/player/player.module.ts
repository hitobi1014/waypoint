import { Module } from '@nestjs/common';
import { UserRepository } from '../auth/user.repository.js';
import { DocumentRepositoryModule } from '../document/document-repository.module.js';
import { ProjectRepositoryModule } from '../project/project-repository.module.js';
import { AchievementService } from './achievement.service.js';
import { UserAchievementRepository } from './user-achievement.repository.js';
import { FeatureLaunchRepository } from './feature-launch.repository.js';
import { QuestService } from './quest.service.js';
import { UserQuestRepository } from './user-quest.repository.js';
import { ExpModule } from './exp.module.js';
import { PlayerController } from './player.controller.js';
import { PlayerProfileRepository } from './player-profile.repository.js';
import { PlayerService } from './player.service.js';

/** 게임화 조회와 설정 API (`/api/player`). EXP 지급은 `ExpModule` */
@Module({
  imports: [ExpModule, ProjectRepositoryModule, DocumentRepositoryModule],
  controllers: [PlayerController],
  // UserRepository 는 상태가 없는 쿼리 모음이라 인증 모듈과 별개로 만들어 써도 된다 (사용자 행 잠금용)
  providers: [
    PlayerService,
    AchievementService,
    QuestService,
    UserQuestRepository,
    FeatureLaunchRepository,
    UserAchievementRepository,
    PlayerProfileRepository,
    UserRepository,
  ],
})
export class PlayerModule {}
