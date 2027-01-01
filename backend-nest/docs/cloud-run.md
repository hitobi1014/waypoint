# Cloud Run 스테이징 배포 가이드 (이슈 #45)

클라우드 설정은 직접 실행하고, 이 문서는 순서와 명령어를 준다. 파일은 이미 레포에 있다.

| 파일 | 역할 |
|---|---|
| `backend-nest/Dockerfile` | 멀티스테이지(빌드 → 운영 의존성 + `dist`), 비루트(`node`), `PORT` 환경변수 |
| `backend-nest/scripts/check-db.mjs` | Supabase 접속 방식 점검 |
| `.github/workflows/backend-nest.yml` | PR: 검사 + 이미지 빌드. main 병합: 검사 후 운영 자동 배포. 수동 실행: 대상(staging/production)을 골라 배포 |

## 결정 사항

- 스테이징 DB는 **별도 Supabase 프로젝트**다. 운영 DB에 V16(`sessions`)을 먼저 적용하면 Render의 Kotlin이 다음 기동에서 Flyway 검증 오류로 뜨지 못한다. 컷오버(#46) 전에는 운영 DB에 V16을 넣지 않는다.
- Supabase는 **Session pooler(5432)**로 접속한다 (세션 설정이 그대로 동작. `statement_timeout`은 pooler가 시작 파라미터를 무시해서 접속 직후 `SET`으로 건다). 연결 수는 인스턴스 최대 2 × 풀 5 = 10.
- 마이그레이션은 배포 직전 **GitHub Actions의 Flyway**가 적용한다 (앱은 적용하지 않는다). 실패하면 배포하지 않는다.
- **운영 배포는 자동**이다. `backend-nest/`(문서 `*.md` 제외), 기존 마이그레이션 폴더, 워크플로 파일이 바뀐 PR을 main에 병합하면 배포한다. 스테이징은 수동(Actions → backend-nest → Run workflow, target 선택)이고, 운영도 같은 방법으로 다시 배포할 수 있다.
- 배포 순서는 검사 → 이미지 → Flyway → 새 리비전(트래픽 없이) → 헬스체크 → 트래픽 전환이고, **앞 단계가 실패하면 뒤는 실행하지 않는다**. 헬스체크까지 실패하면 운영 요청은 이전 리비전이 계속 받는다.
- 단, 마이그레이션은 헬스체크보다 먼저 운영 DB에 적용되고 자동으로 되돌리지 않는다. 그래서 새 마이그레이션은 **이전 코드도 그대로 동작하는 변경**이어야 한다 (컬럼 삭제나 이름 변경은 코드가 더 쓰지 않게 된 다음 배포에서 한다).
- main push 때 Render(Kotlin) 배포(`backend.yml`)는 정리 PR(#46) 전까지 남아 있다.
- 스테이징은 `APP_PROFILE=dev` + 테스트 계정 로그인이다 (GitHub OAuth 없이 로그인 후 API를 확인). 운영 프로필에서는 테스트 로그인이 꺼진다.

## 1. Supabase 스테이징 프로젝트

1. Supabase 대시보드에서 새 프로젝트를 만든다. **리전은 기존 운영 프로젝트와 같게** 한다 (요청마다 쿼리가 여러 번이라 Cloud Run과 가까워야 한다).
2. Project Settings → Database → Connection string → **Session pooler** 주소를 복사한다. 형식은 `postgres://postgres.<ref>:<비밀번호>@aws-0-<region>.pooler.supabase.com:5432/postgres`.
3. 접속 점검 (값은 출력되지 않는다). 마이그레이션 적용 전이라 "마이그레이션 적용 상태"만 실패하는 것이 정상이다.
   ```bash
   cd backend-nest
   read -s DATABASE_URL; export DATABASE_URL   # 붙여 넣고 Enter (화면에 보이지 않는다)
   node scripts/check-db.mjs
   ```
   `시작 파라미터 …` 두 줄은 Supabase pooler에서 FAIL이 정상이다 (서버가 쓰지 않는 방식). 반드시 OK여야 하는 것은 `접속 후 SET …` 줄이다.

## 2. GCP 프로젝트와 API

`PROJECT_ID`, `REGION`(Supabase와 가까운 곳. 한국이면 `asia-northeast3`)을 정한다.

```bash
export PROJECT_ID=<프로젝트 ID> REGION=asia-northeast3
gcloud projects create $PROJECT_ID         # 이미 있으면 생략. 결제 계정 연결은 콘솔에서
gcloud config set project $PROJECT_ID
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com iamcredentials.googleapis.com
```

## 3. Artifact Registry

```bash
gcloud artifacts repositories create pms --repository-format=docker --location=$REGION
# 오래된 이미지 정리: 전부 삭제 대상으로 두고, 최근 5개만 예외로 남긴다.
# (Keep 규칙만 있으면 아무것도 지워지지 않는다. Delete 규칙이 있어야 한다)
cat > /tmp/cleanup.json <<'JSON'
[
  {"name":"delete-old","action":{"type":"Delete"},"condition":{"tagState":"any"}},
  {"name":"keep-recent","action":{"type":"Keep"},"mostRecentVersions":{"keepCount":5}}
]
JSON
gcloud artifacts repositories set-cleanup-policies pms --location=$REGION --policy=/tmp/cleanup.json --no-dry-run
```

## 4. 서비스 계정 (최소 권한)

```bash
# 실행용: 시크릿 읽기만
gcloud iam service-accounts create pms-runtime --display-name="PMS Cloud Run runtime"
# 배포용: GitHub Actions 가 가장해서 쓴다
gcloud iam service-accounts create pms-deployer --display-name="PMS GitHub deployer"

RUNTIME=pms-runtime@$PROJECT_ID.iam.gserviceaccount.com
DEPLOYER=pms-deployer@$PROJECT_ID.iam.gserviceaccount.com
# run.admin: 배포의 --allow-unauthenticated(공개 호출 허용)가 run.services.setIamPolicy 를 요구한다 (run.developer 에는 없다)
gcloud projects add-iam-policy-binding $PROJECT_ID --member=serviceAccount:$DEPLOYER --role=roles/run.admin
gcloud projects add-iam-policy-binding $PROJECT_ID --member=serviceAccount:$DEPLOYER --role=roles/artifactregistry.writer
gcloud iam service-accounts add-iam-policy-binding $RUNTIME --member=serviceAccount:$DEPLOYER --role=roles/iam.serviceAccountUser
```

## 5. 시크릿 (Secret Manager)

값은 명령어에 직접 쓰지 말고 `read -s`로 입력한다 (셸 기록에 남지 않는다).

```bash
read -s V; printf %s "$V" | gcloud secrets create pms-staging-database-url --data-file=-; unset V          # 1단계의 Session pooler 주소
read -s V; printf %s "$V" | gcloud secrets create pms-staging-test-login-password --data-file=-; unset V   # 스테이징 테스트 계정 비밀번호 (충분히 길게)

for s in pms-staging-database-url pms-staging-test-login-password; do
  gcloud secrets add-iam-policy-binding $s --member=serviceAccount:$RUNTIME --role=roles/secretmanager.secretAccessor
done
```

## 6. Workload Identity Federation (키 파일 없이 GitHub → GCP)

```bash
gcloud iam workload-identity-pools create github --location=global
gcloud iam workload-identity-pools providers create-oidc waypoint --location=global \
  --workload-identity-pool=github \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='hitobi1014/waypoint'"

PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')
gcloud iam service-accounts add-iam-policy-binding $DEPLOYER \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/hitobi1014/waypoint"

# 이 값이 GitHub 의 WIF_PROVIDER
gcloud iam workload-identity-pools providers describe waypoint --location=global --workload-identity-pool=github --format='value(name)'
```

속성 조건으로 이 저장소에서 온 토큰만 받는다 (저장소가 공개라서 반드시 필요).

## 7. GitHub 설정

배포 대상마다 Environment(`staging`, 운영은 `production`)를 만든다 (Settings → Environments. `production`에 Required reviewers를 지정하면 자동 배포도 승인을 기다리므로 지정하지 않는다). **이름이 같은 값을 환경마다 다르게** 넣는 구조라 워크플로는 하나다. GitHub는 `GITHUB_`로 시작하는 이름을 허용하지 않아 OAuth 값은 `OAUTH_` 접두사를 쓴다.

공통 값은 Settings → Secrets and variables → Actions의 **Repository variables**에 한 번만 넣는다.

| 종류 | 이름 | 값 |
|---|---|---|
| Repository variable | `GCP_PROJECT_ID`, `GCP_REGION`, `AR_REPOSITORY` | 위 `PROJECT_ID`, `REGION`, `pms` |
| Repository variable | `WIF_PROVIDER` | 6단계 마지막 명령의 출력 |
| Repository variable | `WIF_SERVICE_ACCOUNT` / `RUNTIME_SERVICE_ACCOUNT` | `pms-deployer@…` / `pms-runtime@…` |

환경별 값은 각 Environment에 넣는다.

| 종류 | 이름 | staging | production |
|---|---|---|---|
| Variable | `CLOUD_RUN_SERVICE` | `pms-backend-staging` | `pms-backend` |
| Variable | `FRONTEND_URL` | 임시 프론트 주소(예 `http://localhost:5173`) | 운영 프론트 주소 |
| Variable | `ALLOWED_GITHUB_IDS` | 허용 GitHub 숫자 ID | 같음 |
| Variable | `API_KEY_SHA256` | (선택) API 키의 SHA-256 해시 | (선택) 같은 형식. 비우면 API 키 인증이 꺼진다 |
| Variable | `TEST_LOGIN_USERNAME` | 테스트 계정 ID | (넣지 않는다) |
| Variable | `OAUTH_CLIENT_ID`, `OAUTH_REDIRECT_URI` | (넣지 않는다) | GitHub OAuth 앱의 Client ID, `<운영 프론트 주소>/api/auth/github/callback` |
| Variable | `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID` | (선택, 비우면 의견 사진을 저장하지 않는다) | R2 주소(`https://<계정 ID>.r2.cloudflarestorage.com`), 버킷 이름, API 토큰의 Access Key ID |
| Variable | `FEEDBACK_PROXY_ENABLED` | (넣지 않는다. Vercel 을 거치지 않는다) | `true`. 아래 "의견 도배 막기"의 순서대로 켠다 |
| Secret | `FLYWAY_URL` | `jdbc:postgresql://<Session pooler 호스트>:5432/postgres?sslmode=require` (스테이징 프로젝트) | 같은 형식 (운영 프로젝트) |
| Secret | `DB_USER`, `DB_PASSWORD` | Session pooler의 사용자(`postgres.<ref>`), 비밀번호 | 운영 프로젝트의 것 |

시크릿 값은 로그에 마스킹되고, Flyway에는 환경변수로만 전달한다. Secret Manager 쪽 이름은 스테이징 `pms-staging-database-url`, `pms-staging-test-login-password`, 운영 `pms-database-url`, `pms-github-client-secret`이다 (운영 것은 컷오버 런북에서 만든다).

### 의견 사진 저장소 (Cloudflare R2, 선택)

1. R2에서 비공개 버킷을 만들고(운영 `waypoint-feedback`), Settings → Object lifecycle rules에 접두사 `feedback/`, 365일 뒤 삭제 규칙을 넣는다.
2. 그 버킷만 허용하는 **Object Read & Write** API 토큰을 만든다.
3. Secret Access Key를 Secret Manager에 넣는다. 이름은 운영 `pms-r2-secret-access-key`, 스테이징 `pms-staging-r2-secret-access-key`.

   ```bash
   read -s V; printf %s "$V" | gcloud secrets create pms-r2-secret-access-key --data-file=-; unset V
   gcloud secrets add-iam-policy-binding pms-r2-secret-access-key --member=serviceAccount:$RUNTIME --role=roles/secretmanager.secretAccessor
   ```
4. **시크릿을 만든 다음에** 위 표의 `R2_*` Variable 세 개를 넣는다. `R2_BUCKET`이 비어 있으면 배포는 R2 설정을 모두 건너뛴다.

### 의견 도배 막기 (운영)

Vercel 이 의견 접수 요청에 비밀 헤더를 붙이고, 서버는 그 값이 없는 직접 호출을 거절한다. **순서가 바뀌면 앱의 의견도 거절되므로** 아래 차례를 지킨다.

1. 비밀값을 만든다: `openssl rand -hex 32`
2. Vercel 프로젝트 → Settings → Environment Variables 에 `FEEDBACK_PROXY_SECRET` 을 넣는다 (Production, Sensitive).
3. 같은 값을 Secret Manager 에 넣는다.

   ```bash
   # 새 터미널이면 앞 단계의 변수가 비어 있으므로 다시 정한다
   export PROJECT_ID=<프로젝트 ID> REGION=asia-northeast3
   RUNTIME=pms-runtime@$PROJECT_ID.iam.gserviceaccount.com

   read -s V; printf %s "$V" | gcloud secrets create pms-feedback-proxy-secret --data-file=-; unset V
   gcloud secrets add-iam-policy-binding pms-feedback-proxy-secret --member=serviceAccount:$RUNTIME --role=roles/secretmanager.secretAccessor
   ```
4. `frontend/vercel.json` 의 헤더 설정이 들어간 프론트를 배포한다 (main 병합). 2번을 나중에 했다면 Vercel 에서 다시 배포한다.
5. GitHub `production` 환경에 Variable `FEEDBACK_PROXY_ENABLED=true` 를 넣고, Actions → backend-nest → Run workflow (target: production).
6. 확인한다. 앱에서 의견을 하나 보내면 저장되고, 직접 호출은 403 이어야 한다. 앱의 의견이 거절되면 5번의 Variable 을 지우고 다시 배포한다.

   ```bash
   URL=$(gcloud run services describe pms-backend --region $REGION --format='value(status.url)')
   curl -s -X POST -H 'Content-Type: application/json' -d '{}' $URL/api/feedback                              # 403 FEEDBACK_NOT_ACCEPTED
   curl -s -X POST -H 'Content-Type: application/json' -d '{}' <운영 프론트 주소>/api/feedback                # 400 INVALID_INPUT (헤더가 붙었다)
   ```

   앱에서 보낸 뒤 Cloud Run 로그에 "Vercel 이 사용자 주소를 넘기지 않아"가 있으면 1시간 10건 제한을 여러 사용자가 함께 쓰는 것이므로 `senderIp` 를 고친다.
7. Vercel 프로젝트 → Firewall → Configure → New Rule: Request Path 가 `/api/feedback` 과 같고 Method 가 `POST` 이면 Rate Limit (Fixed Window, 600초에 20번, IP 기준, 429). Review Changes → Publish 해야 적용된다. Hobby 는 횟수 제한 규칙을 하나만 쓸 수 있고, Pro 는 사용량만큼 요금이 붙는다.

## 8. 배포와 확인

Actions → backend-nest → Run workflow (target: staging). 순서: 검사 → 이미지 → Flyway → 새 리비전(트래픽 없이) → 헬스체크 → 트래픽 전환.

```bash
URL=$(gcloud run services describe pms-backend-staging --region $REGION --format='value(status.url)')
curl -s $URL/actuator/health                 # {"status":"UP"}
curl -s -c jar.txt $URL/api/auth/me          # 401 (XSRF-TOKEN 쿠키를 받는다)
TOKEN=$(awk '$6=="XSRF-TOKEN"{print $7}' jar.txt)
read -s PW
curl -s -b jar.txt -c jar.txt -H "X-XSRF-TOKEN: $TOKEN" -H 'Content-Type: application/json' \
  -d "{\"username\":\"<테스트 계정>\",\"password\":\"$PW\"}" $URL/api/auth/test-login
TOKEN=$(awk '$6=="XSRF-TOKEN"{print $7}' jar.txt)
curl -s -b jar.txt $URL/api/projects          # 200, 빈 배열
curl -s -b jar.txt -H "X-XSRF-TOKEN: $TOKEN" -H 'Content-Type: application/json' -d '{"name":"스테이징 확인"}' $URL/api/projects
```

완료 조건: 헬스체크 통과, 로그인 후 API 호출 성공.

### 이전 버전으로 되돌리기

배포한 뒤 문제를 발견하면 이전 리비전으로 트래픽을 돌린다 (DB 마이그레이션은 되돌아가지 않는다).

```bash
gcloud run revisions list --service pms-backend --region $REGION --limit 5
gcloud run services update-traffic pms-backend --region $REGION --to-revisions <이전 리비전>=100
```

다음 자동 배포가 성공하면 트래픽은 다시 새 리비전으로 간다. 콘솔이나 `gcloud`로 직접 새 리비전을 만들면 트래픽이 자동으로 넘어가지 않으니 위 명령으로 넘긴다.

## 9. 콜드스타트 측정

최소 인스턴스가 0이라 유휴 후 첫 요청이 콜드스타트다. 유휴 15분 이상 기다린 뒤 측정한다.

```bash
# 15분 이상 요청하지 않은 뒤
curl -s -o /dev/null -w 'liveness %{time_total}s\n' $URL/actuator/health/liveness
curl -s -o /dev/null -w 'health   %{time_total}s\n' $URL/actuator/health   # 이미 떠 있어 빠르다 (비교용)
```

3회 이상 측정해 아래 표를 채우고 이슈 #45에도 남긴다. 기준: Render(Kotlin) 51.5초. 로컬 컨테이너 기동은 약 0.6초(CPU 제한 없음)였다.

| 날짜 | 구성 | 첫 요청 시간 |
|---|---|---|
| | CPU 1, 512Mi, CPU 부스트 | |

## 10. 운영 전환

운영 서비스 생성, 운영 DB 마이그레이션, 프록시 전환, 롤백은 [`cutover.md`](cutover.md)를 따른다.

## 정리

스테이징은 최소 인스턴스 0이라 요청이 없으면 비용이 없다. 확인이 끝나면 `gcloud run services delete pms-backend-staging --region $REGION` 로 지우고, 필요하면 Supabase 스테이징 프로젝트를 일시 정지한다.
