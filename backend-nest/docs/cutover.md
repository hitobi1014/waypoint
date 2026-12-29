# 운영 컷오버 런북 (이슈 #46)

Render(Kotlin) → Cloud Run(NestJS) 전환 절차. 사용자가 실행하는 단계와 AI가 하는 단계를 구분했다. 날짜와 결과는 실행하면서 채운다.

## 방식과 전제

- **한 번에 전환**: 사용량이 적은 시간에 프론트 프록시 대상을 바꾸고, 문제가 있으면 즉시 되돌린다.
- **DB는 그대로**다 (같은 Supabase 운영 프로젝트). 이전할 데이터가 없고, 새 테이블은 `sessions`(V16) 하나뿐이다.
- 전환하는 순간 **기존 로그인이 모두 풀린다** (세션 저장소가 서버 메모리 → DB). 재로그인 1회.
- GitHub OAuth Callback은 `<프론트 주소>/api/auth/github/callback` 이라 프록시가 바뀌어도 **GitHub 쪽 설정을 바꾸지 않는다**. 새 서버의 `OAUTH_REDIRECT_URI`가 같은 값이면 된다.
- 롤백 유지: 안정화 24시간 + Render 서비스 7일 보존.

| 단계 | 누가 |
|---|---|
| 백업, 시크릿, Render 환경변수, 운영 서비스 배포 실행, 프록시 전환 요청, 스모크, Render 종료 | 사용자 |
| 프록시 대상 변경(프론트 파일/설정) | 프론트 세션 |
| 런북과 명령 준비, 로그 확인 지원, 정리 PR(Kotlin 제거 등) | AI |

## A. 사전 점검 (전환 전)

- [ ] 스테이징 배포가 끝나 헬스체크와 로그인 후 API 호출이 통과했다 (`cloud-run.md` 8단계, 이슈 #45에 기록)
- [ ] 콜드스타트를 측정해 기록했다 (`cloud-run.md` 9단계)
- [ ] 비교 하네스 `pnpm compare` 가 마지막으로 차이 0이다 (코드를 바꿨다면 다시 실행)
- [ ] 게임화 브랜치/마이그레이션이 운영 DB에 모두 적용돼 있다 (`flyway_schema_history` 최신이 V15)
  ```sql
  SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 3;
  ```
- [ ] **운영 DB 백업**: 아래 명령으로 덤프를 받고 파일 크기가 0이 아닌지 확인한다 (값은 화면에 보이지 않는다).
  ```bash
  read -s PROD_URL    # 운영 Session pooler 주소 (postgres://...:5432/postgres)
  docker run --rm -e PGURL="$PROD_URL" -v "$PWD:/out" postgres:17 sh -c 'pg_dump "$PGURL" -Fc -f /out/pms-prod-$(date +%Y%m%d-%H%M).dump'
  ls -l pms-prod-*.dump; unset PROD_URL
  ```
  덤프에는 개인 데이터가 있으므로 레포 밖에 보관한다.
- [ ] **Render 사전 설정 (V16 적용 전에)**: Render 서비스 Environment에 `SPRING_FLYWAY_IGNORE_MIGRATION_PATTERNS=*:missing` 를 추가하고 재배포해 Kotlin이 정상 기동하는지 본다. 이것이 없으면 V16 적용 뒤 Render가 기동하지 못해 롤백이 불가능해진다.
- [ ] 롤백 소요 시간을 확인했다: 프론트 프록시 대상 변경과 재배포에 걸리는 시간 ____ 분 (프론트 세션에서 확인)

## B. 운영 서비스 준비

1. 운영 시크릿을 만든다 (`cloud-run.md` 5단계와 같은 방식, 값은 `read -s`).
   ```bash
   read -s V; printf %s "$V" | gcloud secrets create pms-database-url --data-file=-; unset V          # 운영 Session pooler 주소
   read -s V; printf %s "$V" | gcloud secrets create pms-github-client-secret --data-file=-; unset V   # 기존 GitHub OAuth 앱의 Client Secret
   for s in pms-database-url pms-github-client-secret; do
     gcloud secrets add-iam-policy-binding $s --member=serviceAccount:$RUNTIME --role=roles/secretmanager.secretAccessor
   done
   ```
2. GitHub Environment `production`을 만들고 `cloud-run.md` 7단계 표의 production 열을 채운다. Required reviewers는 지정하지 않는다 (지정하면 자동 배포가 승인을 기다린다).
   - `FRONTEND_URL`, `OAUTH_REDIRECT_URI`는 **현재 Render 서비스에 설정된 값과 같아야** 한다 (`FRONTEND_URL`, `GITHUB_REDIRECT_URI`).
   - `ALLOWED_GITHUB_IDS`도 Render와 같은 값.
3. Actions → backend-nest → Run workflow, **target: production**. 순서: 검사 → 이미지 → **Flyway(운영 DB에 V16 적용)** → Cloud Run(`pms-backend`) 새 리비전 → 헬스체크 → 트래픽 전환.
4. 프록시를 바꾸기 전에 Cloud Run 주소로 직접 확인한다.
   ```bash
   URL=$(gcloud run services describe pms-backend --region $REGION --format='value(status.url)')
   curl -s $URL/actuator/health                       # {"status":"UP"}
   curl -s -o /dev/null -w '%{http_code}\n' $URL/api/auth/me      # 401
   curl -s -X POST -o /dev/null -w '%{http_code}\n' $URL/api/projects   # 403 (CSRF)
   curl -s -o /dev/null -w '%{http_code}\n' $URL/api-docs          # 404 (swagger 꺼짐)
   ```
   운영 프로필이라 테스트 로그인이 없고, OAuth 로그인은 프론트 주소 기준이라 이 단계에서는 확인할 수 없다. 로그인 이후는 전환 뒤 스모크에서 확인한다.
5. 기존 Render와 Cloud Run이 같은 DB를 동시에 쓰는 상태가 된다. 프록시가 한쪽만 가리키므로 실제 요청은 한 서버로만 간다.

## C. 전환

사용량이 적은 시간을 고른다. 시작 시각 ____

1. 프론트 세션에서 프록시 대상을 Cloud Run 주소로 바꾸고 배포한다 (롤백은 같은 방식으로 Render 주소로).
2. 배포가 반영되면 스모크 테스트를 한다 (아래).
3. 하나라도 실패하면 **즉시 롤백**: 프록시 대상을 Render로 되돌린다. 원인은 Cloud Run 로그로 확인한다.
   ```bash
   gcloud run services logs read pms-backend --region $REGION --limit 100
   ```

### 스모크 테스트

- [ ] 로그인 화면 → GitHub 로그인 → 앱 진입 (`/api/auth/me` 200)
- [ ] 새로고침 후에도 로그인 유지, 쿠키 `PMS_SESSION` HttpOnly·Secure·SameSite=Lax
- [ ] 프로젝트 목록과 상세, 마일스톤, 티켓 목록(서브태스크 포함)
- [ ] 프로젝트와 티켓 생성·수정·삭제 (CSRF 헤더가 붙는지)
- [ ] 티켓을 DONE으로 옮겨 EXP 증가, 레벨/업적 알림(`/api/player/stats`)
- [ ] 문서 작성·수정(버전 충돌 시 409)과 기술스택 추가
- [ ] 허용되지 않은 GitHub 계정은 `not_allowed`로 돌아오는지 (가능하면)
- [ ] 로그아웃 후 `/api/auth/me` 401
- [ ] 콜드스타트: 유휴 후 첫 요청 시간 ____ 초 (Render 51.5초 대비)

## D. 안정화 (24시간 이상)

완료 조건: Kotlin 서버 없이 24시간 이상 이상 없음. 전환 시각 ____ → 확인 시각 ____

- [ ] 에러 로그가 없거나 설명 가능하다
  ```bash
  gcloud logging read 'resource.type="cloud_run_revision" AND resource.labels.service_name="pms-backend" AND severity>=ERROR' --limit 50 --freshness=24h
  ```
- [ ] 5xx 응답이 없다 (Cloud Run 콘솔 → pms-backend → 지표)
- [ ] DB 연결 수가 한도 이내 (Supabase 대시보드 → Database → 연결)
- [ ] 게임화 `stats`에서 이상한 중복 지급이 없다 (`exp_events`, `user_achievements`, `user_quests`)
- [ ] 이 기간 동안 Render를 직접 호출하는 클라이언트가 없다 (Render 로그에 요청이 없다)

## E. 롤백 유지와 정리

- Render 서비스는 안정화 뒤에도 **7일** 지우지 않고 둔다 (무료 플랜이라 비용 없음, 잠들어 있다). 이 기간 롤백 = 프록시 대상 되돌리기.
- 롤백하면 그 사이 Cloud Run에서 만든 데이터는 같은 DB에 있어 그대로 보인다. Cloud Run이 발급한 세션은 Kotlin이 모르므로 재로그인 1회.
- 7일 뒤 (날짜 ____):
  - [ ] Render 서비스 삭제, GHCR의 `waypoint-backend` 이미지 정리
  - [ ] GitHub Secret `RENDER_DEPLOY_HOOK_URL` 삭제
  - [ ] Render 환경변수 `SPRING_FLYWAY_IGNORE_MIGRATION_PATTERNS`는 서비스와 함께 사라진다

## F. 정리 PR (AI, 안정화 뒤)

별도 브랜치에서 한 번에 한다. 컷오버 PR과 섞지 않는다.

1. Kotlin 마지막 상태에 태그 `kotlin-final` 을 달고 `backend/`(Kotlin 소스, Gradle, Dockerfile)를 삭제한다.
2. Flyway V1~V15를 `backend-nest/db/migration` 으로 옮겨 폴더를 하나로 합친다 (내용 변경 없음, 위치만).
3. `backend-nest/` 를 `backend/` 로 `git mv`하고 경로 참조를 고친다 (워크플로 `paths`와 `working-directory`, Dockerfile 컨텍스트, Flyway 마운트, `test/support/migrations.ts`, `compare/`, README, 문서).
4. `backend.yml`(Render 배포)을 지운다. 운영 배포의 main push 자동 전환과 승인 해제는 Waypoint 티켓 #99에서 먼저 했다.
5. `backend/docker-compose.yml`(로컬 DB)을 새 `backend/` 로 옮긴다.
6. `backend/CLAUDE.md` 를 새 스택 기준으로 재작성한다 (Kotlin/학습 모드 규칙 제거, 구조 먼저 제안 한 줄 유지, soft delete·인증·마이그레이션 규칙 유지). 루트 README와 배포 문서를 갱신한다. 프론트 문서의 백엔드 실행 방법은 프론트 세션에서 고친다.
