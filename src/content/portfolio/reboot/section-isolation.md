# 한 API의 실패가 모임 상세 화면 전체를 막지 않도록, 서버에서 데이터를 미리 받아 넘기고 섹션마다 로딩·에러 경계 구분

`Next.js App Router` `TanStack Query` `HydrationBoundary` `Suspense` `ErrorBoundary` `loading.tsx`

## 문제 정의

- 모임 상세는 **데이터 4개(모임 정보·참가자·리뷰·관련 모임)를 5개 섹션에 나눠 보여줍니다**.
- 처음 구현은 섹션마다 `useQuery`로 받고 `if(!data) return null` 가드와 `Suspense fallback={null}`을 썼고, API 하나가 실패했을 때의 처리가 정의되지 않았습니다.

## 가설 설정

`loading.tsx`는 페이지 전체를 하나의 Suspense로 감싸는 구조라, API마다 다른 섹션 스켈레톤은 만들 수 없는지에 대한 궁금증이 생겼습니다. 이를 섹션을 독립으로 렌더할지, 일부는 묶을지(`useSuspenseQueries`)로 고민한 결과, **5개 섹션을 묶지 않고 섹션마다 `ErrorBoundary` → `Suspense`(전용 스켈레톤) 순으로 독립시키도록 계획했습니다**.

## 검증 및 조치

**첫 화면부터 데이터가 채워진 상태로 보이게 하려고 서버에서 먼저 받습니다**. 하이드레이션된 캐시를 바로 써서 섹션의 로딩 분기 없이 내용을 그리고, `generateMetadata`로 모임 이름·설명을 페이지 메타데이터에도 넣습니다. 서버가 기다리는 동안 비어 보이는 화면은 아래 `loading.tsx` 항목이 맡습니다.

### 서버에서 먼저 받아 하이드레이션으로 넘기기

- `page.tsx`가 모임 정보를 먼저 받고(없거나 실패 시, `notFound()`), 참가자 첫 페이지·리뷰 4개·관련 모임을 `Promise.all`로 prefetch한 뒤, `dehydrate` → `HydrationBoundary`로 넘깁니다. `generateMetadata`도 같은 함수로 제목·설명을 만듭니다.
- 클라이언트 섹션은 `useSuspenseQuery`·`useSuspenseInfiniteQuery`로 이 캐시를 이어 받습니다. **캐시가 있는 섹션은 로딩 분기 없이 바로 그려집니다**.
- 진화 과정:
  - 목데이터 + `HydrationBoundary` 골격 → API 연동 → `useSuspenseQuery`로 전환과 스켈레톤 5종·`ErrorBoundary` → `loading.tsx` → 섹션 별 파일 분리 → `getQueryClient` 적용 → 쿼리 키 팩토리

### 섹션마다 로딩·에러 경계 나누기

- 컨테이너(`meetupContainer/index.tsx`)는 **섹션 5개를 `ErrorBoundary`(`react-error-boundary`) → `Suspense`(전용 스켈레톤) → 섹션 컴포넌트 순으로 나열합니다**. 각 섹션 파일이 자기 쿼리 훅을 호출합니다.
- "다시 시도" 버튼은 `resetErrorBoundary()`와 `router.refresh()`를 함께 호출합니다.
- `useQuery` + `fallback={null}` + 가드 구조에서 `useSuspenseQuery`로 바꾸면서 **섹션 안의 로딩 분기와 `null` 가드가 사라졌습니다**.

### 서버가 기다리는 동안의 빈 화면 → `loading.tsx`

- 원인: 서버 컴포넌트의 `await`가 끝나야 본문이 나가므로, **prefetch가 가장 느린 API에 묶이는 동안 화면이 비어 보입니다**. 섹션별 `Suspense` fallback은 하이드레이션 이후에야 의미가 있어서 이 구간을 덮지 못합니다.
- 해결: 라우트 `loading.tsx`에 섹션 스켈레톤 5개를 그대로 조합했습니다. 서버 대기 → 하이드레이션 → 실제 내용으로 이어질 때 **레이아웃이 끊기지 않게 하려는 것입니다**.
- 정리하면 로딩 UI가 두 층입니다. **서버 대기는 `loading.tsx`, 하이드레이션 이후 섹션 단위는 `Suspense`**

## 확인 및 결과

![섹션별 렌더링 및 에러 처리 구조 개선 전후. 03-30에는 섹션마다 useQuery를 쓰고 데이터가 없으면 null을 반환했으며 API 실패 처리가 정해지지 않았고, 03-31부터 04-09까지 서버 대기 구간은 loading.tsx 스켈레톤 5개, 섹션 5개는 ErrorBoundary와 Suspense와 전용 스켈레톤으로 바꿔 실패한 섹션만 다시 시도 UI를 보이고 나머지는 그대로 표시합니다.](images/section-isolation.png)

| 구분 | 내용 |
| --- | --- |
| Before | 섹션마다 로딩 분기가 흩어져 있고 `fallback={null}`, API 하나가 실패했을 때의 처리가 정의되지 않았습니다. |
| After | 로딩 분기 코드가 섹션에서 사라지고(Suspense가 보장), 실패한 섹션에만 "다시 시도"가 나옵니다. 서버 대기 구간은 `loading.tsx`가 같은 스켈레톤으로 덮습니다. |
