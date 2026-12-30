# PWA 배포 시 캐시 헤더 안내

서버 설정은 직접 수정한다. 이 문서는 **무엇을 어떻게 설정해야 하는지**만 정리한다.

## 왜 필요한가
서비스 워커(`sw.js`)와 `index.html`이 브라우저나 CDN에 오래 캐시되면, 새로 배포해도 **새 버전을 감지하지 못한다.**
(앱의 자동 업데이트는 브라우저가 `sw.js`를 새로 받아 비교해서 달라진 걸 발견해야 시작된다.)

## 파일별 규칙
| 파일 | 헤더 | 이유 |
|---|---|---|
| `/index.html` (및 SPA 폴백으로 내려가는 모든 라우트) | `Cache-Control: no-cache` | 새 JS/CSS 해시 파일을 가리키는 진입점이라 항상 최신이어야 함 |
| `/sw.js` | `Cache-Control: no-cache` | 서비스 워커 갱신 감지의 기준 파일 |
| `/version.json` | `Cache-Control: no-cache` | 최신 버전인지 비교하는 기준 파일 |
| `/workbox-*.js` | 해시 포함 파일명이라 장기 캐시 가능 | `public, max-age=31536000, immutable` 권장 |
| `/manifest.webmanifest` | `Cache-Control: no-cache` | 아이콘·이름 변경이 바로 반영되게 |
| `/assets/*` (해시 파일명) | `public, max-age=31536000, immutable` | 파일명이 바뀌면 새 파일이라 안전 |
| `/icons/*` | 짧은 캐시 또는 `no-cache` | 파일명에 해시가 없어서 교체 시 반영이 필요 |

`no-cache`는 "캐시하지 말라"가 아니라 "쓰기 전에 서버에 변경 여부를 확인하라"는 뜻이라, 변경이 없으면 304로 빠르게 응답한다.

## SPA 폴백
`/tickets/new`, `/projects/1/edit` 같은 경로를 직접 열었을 때 서버가 `index.html`을 돌려줘야 한다.
`/api/*`는 폴백에서 제외하고 백엔드로 프록시한다. (서비스 워커도 같은 이유로 `/api`를 폴백과 캐시에서 제외해 둠)

## 예시 (nginx)
```nginx
location = /index.html            { add_header Cache-Control "no-cache"; }
location = /sw.js                 { add_header Cache-Control "no-cache"; }
location = /manifest.webmanifest  { add_header Cache-Control "no-cache"; }
location /assets/                 { add_header Cache-Control "public, max-age=31536000, immutable"; }
location /api/                    { proxy_pass http://backend; }   # 기존 설정 유지
location /                        { try_files $uri /index.html; add_header Cache-Control "no-cache"; }
```
- `add_header`는 `location` 블록마다 따로 적어야 한다 (상위 블록 값을 상속하지 않음).
- Cloudflare 등 CDN을 쓰면 `sw.js`, `index.html`을 "캐시 우회" 또는 "원본 헤더 존중"으로 두어야 한다.

## 확인 방법
```bash
curl -sI https://<배포 주소>/sw.js | grep -i cache-control
curl -sI https://<배포 주소>/index.html | grep -i cache-control
```
둘 다 `no-cache`여야 한다. 배포 후 앱을 열어둔 상태에서 최대 1시간(자동 확인 주기) 안에, 또는 다른 앱에 갔다가 돌아왔을 때 "새 버전으로 업데이트하는 중" 토스트가 뜨고 새로고침되어야 정상이다. (글을 쓰는 중이면 마칠 때까지 미룬다)

## HTTPS
Android Chrome에서 설치 가능한 PWA가 되려면 **HTTPS**(또는 `localhost`)가 필수다. 배포 주소가 HTTPS인지 확인한다.
