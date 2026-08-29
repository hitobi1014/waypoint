# EmptyProject 컴포넌트 디자인 구현 가이드

## 현재 상태
- 기본 구조만 있고 레이아웃/스타일링 부재
- border-dotted가 있지만 중앙 정렬 및 간격 조정 필요

## 목표 디자인 (ai/img.png 기준)
1. **중앙 정렬된 빈 상태 화면**
2. **아이콘**: 연한 파란색 배경의 원형/사각형 컨테이너 안에 폴더 아이콘
3. **제목**: "아직 프로젝트가 없어요" (굵은 폰트)
4. **설명**: "첫 프로젝트를 만들어 작업을 정리해보세요" (회색 텍스트, 얇은 폰트)
5. **버튼**: 파란색 "+ New Project" 버튼

---

## 수정 방안

### 1. 전체 레이아웃 구조
```tsx
<div className="flex min-h-[400px] flex-col items-center justify-center py-12">
  {/* 아이콘 영역 */}
  {/* 텍스트 영역 */}
  {/* 버튼 */}
</div>
```

**적용할 클래스:**
- `flex flex-col`: 세로 방향 플렉스박스
- `items-center justify-center`: 가로/세로 중앙 정렬
- `py-12`: 상하 여백
- `min-h-[400px]`: 최소 높이 설정

---

### 2. 아이콘 영역 디자인

```tsx
<div className="mb-4 flex h-16 w-16 items-center justify-center rounded-lg bg-blue-50">
  <FolderKanban className="h-8 w-8 text-blue-500" />
</div>
```

**적용할 클래스:**
- `h-16 w-16`: 64px x 64px 크기
- `rounded-lg`: 둥근 모서리
- `bg-blue-50`: 연한 파란색 배경 (Tailwind 기본 팔레트)
- `flex items-center justify-center`: 아이콘 중앙 정렬
- `mb-4`: 아래 여백
- 아이콘: `h-8 w-8 text-blue-500` (파란색 아이콘)

**대안 (원형으로 만들고 싶다면):**
- `rounded-full` 사용

---

### 3. 텍스트 영역

```tsx
<div className="mb-6 text-center">
  <h3 className="mb-2 text-lg font-semibold text-foreground">
    아직 프로젝트가 없어요
  </h3>
  <p className="text-sm text-muted-foreground">
    첫 프로젝트를 만들어 작업을 정리해보세요
  </p>
</div>
```

**적용할 클래스:**
- `text-center`: 중앙 정렬
- `mb-6`: 버튼과의 간격
- 제목: `text-lg font-semibold text-foreground` (큰 글씨, 굵게)
- 설명: `text-sm text-muted-foreground` (작은 글씨, 회색)
- `mb-2`: 제목과 설명 사이 간격

---

### 4. 버튼 영역

**Option A - 직접 Button 컴포넌트 사용:**
```tsx
<Button>
  <Plus className="mr-2 h-4 w-4" />
  New Project
</Button>
```

**Option B - NewProjectButton 컴포넌트 활용:**
```tsx
<NewProjectButton />
```

만약 NewProjectButton이 이미 스타일링되어 있다면 그대로 사용하고,
그렇지 않다면 shadcn Button 컴포넌트를 직접 사용하는 것이 좋습니다.

**Button 기본 스타일:**
- shadcn의 기본 Button은 이미 파란색(primary) 배경 제공
- `<Plus />` 아이콘을 왼쪽에 추가하려면 `lucide-react`의 `Plus` import 필요

---

## 최종 코드 구조 예시

```tsx
import { FolderKanban, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function EmptyProject() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center py-12">
      {/* Icon */}
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-lg bg-blue-50">
        <FolderKanban className="h-8 w-8 text-blue-500" />
      </div>

      {/* Text */}
      <div className="mb-6 text-center">
        <h3 className="mb-2 text-lg font-semibold text-foreground">
          아직 프로젝트가 없어요
        </h3>
        <p className="text-sm text-muted-foreground">
          첫 프로젝트를 만들어 작업을 정리해보세요
        </p>
      </div>

      {/* Button */}
      <Button>
        <Plus className="mr-2 h-4 w-4" />
        New Project
      </Button>
    </div>
  );
}
```

---

## 추가 고려사항

### 1. NewProjectButton 컴포넌트 확인 필요
- 만약 `NewProjectButton`이 이미 구현되어 있고 적절한 스타일을 가지고 있다면 재사용
- 그렇지 않다면 위 예시처럼 `Button` 컴포넌트 직접 사용

### 2. 색상 커스터마이징
현재 프로젝트의 primary 색상이 보라색 계열로 변경되어 있으므로:
- `bg-blue-50` → `bg-primary/10` (primary 색상의 10% 투명도)
- `text-blue-500` → `text-primary`

이렇게 하면 프로젝트의 테마 색상과 일치합니다.

### 3. 반응형 고려
- 모바일에서도 잘 보이도록 `px-4` 등 좌우 패딩 추가 가능
- 아이콘 크기를 모바일에서 조금 작게 조정 가능 (옵션)

---

## 단계별 수정 순서

1. ✅ 전체 컨테이너 중앙 정렬 클래스 추가
2. ✅ 아이콘 영역을 원형/사각형 배경 컨테이너로 감싸기
3. ✅ 텍스트를 제목/설명으로 분리하고 스타일 적용
4. ✅ 버튼에 Plus 아이콘 추가 및 스타일링
5. ✅ 불필요한 `border-2 border-dotted` 제거

---

## 참고: Tailwind CSS 클래스 설명

| 클래스 | 의미 |
|--------|------|
| `flex` | Flexbox 활성화 |
| `flex-col` | 세로 방향 정렬 |
| `items-center` | 교차축 중앙 정렬 |
| `justify-center` | 주축 중앙 정렬 |
| `min-h-[400px]` | 최소 높이 400px |
| `h-16 w-16` | 64px x 64px |
| `rounded-lg` | border-radius: 0.5rem |
| `bg-blue-50` | 연한 파란색 배경 |
| `text-blue-500` | 중간 톤 파란색 텍스트 |
| `mb-4, mb-6` | margin-bottom: 1rem, 1.5rem |
| `text-lg` | font-size: 1.125rem |
| `font-semibold` | font-weight: 600 |
| `text-muted-foreground` | shadcn 테마의 회색 텍스트 |
