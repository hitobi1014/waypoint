#!/usr/bin/env bash
# Vercel 의 Ignored Build Step. Root Directory(frontend/)에서 실행된다.
# 종료 코드: 0 = 빌드 건너뜀, 1 = 빌드 진행
# 판단할 수 없는 경우는 모두 빌드한다 (배포 누락이 불필요한 빌드보다 나쁘다)

build() {
  echo "빌드 진행: $1"
  exit 1
}

previous="${VERCEL_GIT_PREVIOUS_SHA:-}"

[ -n "$previous" ] || build "직전 성공 배포가 없음"
git cat-file -e "${previous}^{commit}" 2>/dev/null ||
  build "직전 배포 커밋이 clone 에 없음"
[ "$(git rev-parse "$previous")" != "$(git rev-parse HEAD)" ] ||
  build "같은 커밋의 재배포"

# '.' 은 현재 폴더(frontend/). 변경이 없으면 0, 있으면 1, 오류면 그 밖의 값
git diff --quiet "$previous" HEAD -- . || build "frontend 변경 있음"

echo "빌드 건너뜀: ${previous} 이후 frontend 변경 없음"
exit 0
