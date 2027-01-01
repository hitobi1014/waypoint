import { UnsupportedMediaTypeException } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { Logger } from 'nestjs-pino';
import { assertFeedbackProxy, isFeedbackIntake } from './common/http/feedback-intake.js';
import { AppSchemaValidationPipe } from './common/validation/schema-validation.pipe.js';
import { isLocalOrDev, type AppConfig } from './config/app-config.js';

/** 문서 본문 최대 10만 자(UTF-8 로 최대 약 300KB) + 여유. express 기본값(100KB)으로는 모자란다 */
const JSON_BODY_LIMIT = '1mb';
/** 의견 접수만 사진(JPEG 2MB, base64 로 약 2.7MB)을 함께 받는다 */
const FEEDBACK_BODY_LIMIT = '4mb';

const BODY_METHODS = new Set(['POST', 'PUT', 'PATCH']);

/** 본문이 있는 요청은 JSON 만 받는다. 아니면 415 */
function requireJsonBody(req: Request, _res: Response, next: NextFunction) {
  const hasBody = Number(req.headers['content-length'] ?? 0) > 0 || req.headers['transfer-encoding'] !== undefined;
  if (BODY_METHODS.has(req.method) && hasBody && !req.is('json')) {
    return next(new UnsupportedMediaTypeException());
  }
  next();
}

/**
 * `main.ts` 와 테스트가 같은 설정을 쓰도록 앱 설정을 한곳에 모은다.
 * CORS 는 열지 않는다 (프론트는 프록시를 통해 같은 origin 으로 호출한다).
 */
export function configureApp(app: NestExpressApplication, config: AppConfig): void {
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks(); // Cloud Run 이 보내는 SIGTERM 에 정상 종료

  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY);

  // 프록시를 거치지 않은 의견은 최대 4MB 인 본문을 읽기 전에 거절한다
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (isFeedbackIntake(req)) assertFeedbackProxy(req, config.FEEDBACK_PROXY_SECRET);
    next();
  });
  app.use(requireJsonBody);
  // 먼저 맞는 파서가 본문을 읽으면 다음 파서는 건너뛴다
  app.useBodyParser('json', {
    limit: FEEDBACK_BODY_LIMIT,
    type: (req) => isFeedbackIntake(req as Request) && Boolean((req as Request).is('json')),
  });
  app.useBodyParser('json', { limit: JSON_BODY_LIMIT });
  app.useGlobalPipes(new AppSchemaValidationPipe());

  if (isLocalOrDev(config)) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('PMS API Documentation')
        .setDescription('개인용 Project Management System API')
        .setVersion('v1.0.0')
        .build(),
    );
    SwaggerModule.setup('swagger-ui', app, document, { jsonDocumentUrl: 'api-docs' });
  }
}
