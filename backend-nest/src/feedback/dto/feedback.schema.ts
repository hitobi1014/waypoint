import { z } from 'zod';
import { ValidationLimits } from '../../common/constant/validation-limits.js';
import { FEEDBACK_STATUSES, FEEDBACK_TYPES, TICKET_PRIORITIES } from '../../db/schema/index.js';
import { decodeJpeg } from '../feedback-photo.js';

const CONTENT_MAX = ValidationLimits.FEEDBACK_CONTENT_MAX_LENGTH;
const META_MAX = ValidationLimits.FEEDBACK_META_MAX_LENGTH;
const EMAIL_MAX = 254;

/** 로그인 없이 받는 값이라 PostgreSQL 이 저장하지 못하는 NUL 문자는 지운다 */
const cleaned = z.string().transform((value) => value.replaceAll('\0', '').trim());

/** 앱이 자동으로 채우는 값. 비어 있으면 null */
const meta = cleaned
  .refine((value) => value.length <= META_MAX, { message: `${META_MAX}자를 초과할 수 없습니다` })
  .nullish()
  .transform((value) => value || null);

const EMAIL_MESSAGE = '이메일 형식이 올바르지 않습니다';
const replyEmail = cleaned
  .refine((value) => value === '' || (value.length <= EMAIL_MAX && z.email().safeParse(value).success), {
    message: EMAIL_MESSAGE,
  })
  .nullish()
  .transform((value) => value || null);

/** JPEG 를 base64 로 담은 문자열. 검증을 통과하면 Buffer 가 된다 */
const photo = z
  .string()
  .transform((value, ctx) => {
    const decoded = decodeJpeg(value);
    if (decoded) return decoded;
    ctx.addIssue({ code: 'custom', message: '사진은 2MB 이하의 JPEG 여야 합니다' });
    return z.NEVER;
  })
  .nullish()
  .transform((value) => value ?? null);

export const submitFeedbackSchema = z.object({
  /** 프로젝트의 접수 키 */
  accessKey: z.string({ error: '접수 키는 필수입니다' }).min(1).max(64),
  /** 앱이 의견마다 만드는 UUID. 재전송할 때 같은 값을 보낸다 */
  id: z.uuid({ error: '의견 id 는 UUID 여야 합니다' }).transform((value) => value.toLowerCase()),
  type: z.enum(FEEDBACK_TYPES),
  content: cleaned
    .refine((value) => value !== '', { message: '내용은 필수입니다' })
    .refine((value) => value.length <= CONTENT_MAX, { message: `내용은 ${CONTENT_MAX}자를 초과할 수 없습니다` }),
  screen: meta,
  appVersion: meta,
  osVersion: meta,
  device: meta,
  replyEmail,
  photo,
});

export const updateFeedbackStatusSchema = z.object({ status: z.enum(FEEDBACK_STATUSES) });

export const createFeedbackTicketSchema = z.object({
  title: z
    .string({ error: '티켓 제목은 필수입니다' })
    .trim()
    .refine((value) => value !== '', { message: '티켓 제목은 필수입니다' })
    .refine((value) => value.length <= 100, { message: '티켓 제목은 100자를 초과할 수 없습니다.' }),
  priority: z.enum(TICKET_PRIORITIES).default('MEDIUM'),
});

export const updateFeedbackChannelSchema = z.object({ enabled: z.boolean({ error: 'enabled 는 필수입니다' }) });

export type SubmitFeedbackRequest = z.output<typeof submitFeedbackSchema>;
export type UpdateFeedbackStatusRequest = z.output<typeof updateFeedbackStatusSchema>;
export type CreateFeedbackTicketRequest = z.output<typeof createFeedbackTicketSchema>;
export type UpdateFeedbackChannelRequest = z.output<typeof updateFeedbackChannelSchema>;
