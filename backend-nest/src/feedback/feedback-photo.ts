import { ValidationLimits } from '../common/constant/validation-limits.js';

const MAX_BYTES = ValidationLimits.FEEDBACK_PHOTO_MAX_BYTES;
const MAX_BASE64_LENGTH = Math.ceil(MAX_BYTES / 3) * 4;
const JPEG_START = Buffer.from([0xff, 0xd8, 0xff]);

/** base64 로 받은 JPEG 를 푼다. base64 가 아니거나, JPEG 가 아니거나, 2MB 를 넘으면 undefined */
export function decodeJpeg(base64: string): Buffer | undefined {
  if (base64.length > MAX_BASE64_LENGTH) return undefined;
  const bytes = Buffer.from(base64, 'base64');
  // Buffer 는 잘못된 글자를 조용히 건너뛰므로 되돌린 값이 같은지 확인한다
  if (bytes.toString('base64') !== base64) return undefined;
  if (bytes.length > MAX_BYTES || !bytes.subarray(0, JPEG_START.length).equals(JPEG_START)) return undefined;
  return bytes;
}

/** R2 객체 경로. 앱마다 버킷을 만들지 않고 프로젝트 ID 로 나눈다 */
export const photoKeyOf = (projectId: number, clientId: string): string => `feedback/${projectId}/${clientId}.jpg`;
