# 1단계: 의존성 설치와 빌드 (pnpm 버전은 package.json 의 packageManager 를 따른다)
FROM node:24-slim AS build
WORKDIR /app
RUN corepack enable

# 잠금 파일이 같으면 의존성 레이어를 재사용한다
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src src
RUN pnpm build

# 개발 의존성을 지워 운영 의존성만 남긴다
RUN pnpm prune --prod

# 2단계: 실행에는 Node, 운영 의존성, 빌드 결과만 담는다
FROM node:24-slim
WORKDIR /app

ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/dist ./dist

# 비루트 사용자 (node 이미지에 있다)
USER node

# Cloud Run 이 PORT 를 주입한다 (기본 8080)
ENV PORT=8080
EXPOSE 8080
CMD ["node", "dist/main.js"]
