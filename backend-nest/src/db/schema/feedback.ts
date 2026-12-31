import { boolean, index, pgTable, text, unique, uuid, varchar } from 'drizzle-orm/pg-core';
import { auditColumns, bigintColumn, pk } from './columns.js';
import { type FeedbackStatus, type FeedbackType } from './enums.js';
import { projects } from './projects.js';
import { tickets } from './tickets.js';

/** 프로젝트별 의견 접수 창구. 접수 키는 비밀이 아니라 어느 프로젝트의 의견인지 알려 주는 식별자다 */
export const feedbackChannels = pgTable(
  'feedback_channels',
  {
    id: pk(),
    projectId: bigintColumn('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    accessKey: varchar('access_key', { length: 64 }).notNull(),
    enabled: boolean('enabled').notNull().default(true),
    ...auditColumns(),
  },
  (t) => [
    unique('uk_feedback_channels_project').on(t.projectId),
    unique('uk_feedback_channels_access_key').on(t.accessKey),
  ],
);

/** 앱 사용자가 보낸 의견. hard delete 이며 1년이 지나면 지운다 */
export const feedbacks = pgTable(
  'feedbacks',
  {
    id: pk(),
    projectId: bigintColumn('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    /** 앱이 만든 UUID. 재전송해도 한 건만 남긴다 */
    clientId: uuid('client_id').notNull(),
    type: varchar('type', { length: 20 }).$type<FeedbackType>().notNull(),
    status: varchar('status', { length: 20 }).$type<FeedbackStatus>().notNull().default('NEW'),
    content: text('content').notNull(),
    screen: varchar('screen', { length: 100 }),
    appVersion: varchar('app_version', { length: 100 }),
    osVersion: varchar('os_version', { length: 100 }),
    device: varchar('device', { length: 100 }),
    replyEmail: varchar('reply_email', { length: 254 }),
    /** 사진의 R2 객체 경로. 사진이 없거나 저장하지 못했으면 null */
    photoKey: varchar('photo_key', { length: 255 }),
    /** 보낸 곳(IP)의 날짜별 HMAC. 횟수 제한에만 쓴다 */
    senderHash: varchar('sender_hash', { length: 64 }).notNull(),
    ticketId: bigintColumn('ticket_id').references(() => tickets.id, { onDelete: 'set null' }),
    ...auditColumns(),
  },
  (t) => [
    unique('uk_feedbacks_project_client').on(t.projectId, t.clientId),
    index('idx_feedbacks_project_id').on(t.projectId, t.id.desc()),
    index('idx_feedbacks_created_at').on(t.createdAt),
    index('idx_feedbacks_sender').on(t.senderHash, t.createdAt),
    index('idx_feedbacks_ticket_id').on(t.ticketId),
  ],
);

export type FeedbackChannelRow = typeof feedbackChannels.$inferSelect;
export type FeedbackRow = typeof feedbacks.$inferSelect;
export type NewFeedbackRow = typeof feedbacks.$inferInsert;
