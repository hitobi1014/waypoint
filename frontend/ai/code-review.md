# Code Review

## 요약
프로젝트 리스트 페이지 구현. 전반적으로 컴포넌트 분리가 잘 되어 있으나, **localStorage 사용 및 TanStack Query 미사용**이 컨벤션 위반입니다.

---

## 🔴 반드시 수정

### 1. **ProjectList.tsx - TanStack Query 미사용 (컨벤션 위반)**
**위치**: `src/features/project/pages/ProjectList.tsx:6`

```typescript
import { mockProjects } from '@/features/project/mocks/projects.ts';
```

**문제점**:
- CLAUDE.md 컨벤션: "서버에서 오는 데이터는 반드시 TanStack Query를 통해서만 가져온다. `useEffect` + `fetch` 직접 호출 금지."
- 현재는 mock 데이터를 직접 import하고 있어, 향후 실제 API 연동 시 전체 구조를 다시 수정해야 함

**수정 방안**:
```typescript
// features/project/api/useProjects.ts 생성
import { useQuery } from '@tanstack/react-query';
import type { Project } from '@/features/project/types';

export function useProjects() {
  return useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => {
      // TODO: 실제 API 구현 시 fetch로 교체
      // const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/projects`);
      // return res.json();

      // 임시 mock 반환
      return mockProjects;
    },
  });
}

// ProjectList.tsx에서 사용
const { data: projects = [], isLoading } = useProjects();
```

### 2. **ProjectList.tsx - localStorage 직접 사용**
**위치**: `src/features/project/pages/ProjectList.tsx:12, 16, 23`

**문제점**:
- view mode 저장은 UI 상태이므로 민감하지 않지만, localStorage 직접 사용 패턴이 코드베이스에 퍼지면 향후 민감 정보 저장 위험
- "여러 컴포넌트가 공유하는 클라이언트 상태는 Zustand로 분리" 컨벤션 미준수

**수정 방안**:
```typescript
// store/uiStore.ts (또는 features/project/store.ts)
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type ViewMode = 'grid' | 'list';

interface ProjectUIStore {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

export const useProjectUIStore = create<ProjectUIStore>()(
  persist(
    (set) => ({
      viewMode: 'grid',
      setViewMode: (mode) => set({ viewMode: mode }),
    }),
    {
      name: 'project-ui-storage',
    }
  )
);

// ProjectList.tsx
const { viewMode, setViewMode } = useProjectUIStore();
```

### 3. **types.ts - Project status 불일치 (중대한 문제)**
**위치**: `src/features/project/types.ts:4`

```typescript
export type ProjectStatus =
  'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED';
```

**문제점**:
- CLAUDE.md에 명시된 백엔드 스펙: `ACTIVE`, `ON_HOLD`, `COMPLETED`, `ARCHIVED` (4개)
- 프론트엔드 구현: `PLANNING` 추가 (5개)
- **백엔드와 동기화되지 않은 enum 값 사용**

**수정 방안**:
1. 백엔드 ERD(`ai/erd.md`)를 확인하니 백엔드도 `PLANNING` 없음
2. 두 가지 선택지:
   - (A) `PLANNING` 제거하고 백엔드 스펙에 맞춤
   - (B) 백엔드에 `PLANNING` 추가 요청 후 양쪽 동기화
3. **현재는 (A) 선택 권장** - 백엔드 스펙 우선

---

## 🟡 개선 제안

### 1. **ProjectCard.tsx - 날짜 포맷 하드코딩**
**위치**: `src/components/project/ProjectCard.tsx:17-20`

```typescript
const updatedDate = new Date(project.updatedAt).toLocaleDateString('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});
```

**제안**:
- date-fns가 이미 설치되어 있으므로 이를 활용하여 일관성 유지
- 향후 다국어 지원 시 편리함

```typescript
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

const updatedDate = format(new Date(project.updatedAt), 'PPP', { locale: ko });
```

### 2. **ProjectCard.tsx - Progress bar 색상 개선**
**위치**: `src/components/project/ProjectCard.tsx:45-50`

**제안**:
- 현재 모든 상태에서 동일한 primary 색상 사용
- 진행률에 따라 색상 변화 (예: 0-30% 빨강, 30-70% 노랑, 70-100% 초록) 또는
- 프로젝트 상태에 따라 색상 변화 (COMPLETED는 green, ON_HOLD는 orange 등)

### 3. **ProjectList.tsx - 빈 상태 처리 부재**
