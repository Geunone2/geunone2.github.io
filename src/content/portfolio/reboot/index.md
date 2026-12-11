# RE:BOOT(커뮤니티형 모임 플랫폼) 2026.03 ~ 2026.05

Github 링크 [https://github.com/Re-bootWorks/Reboot](https://github.com/Re-bootWorks/Reboot)

> 한 줄 소개: 관심사에 맞는 모임을 탐색하고, 참여·개설·관리·리뷰 기능을 제공하는 커뮤니티형 모임 플랫폼

## 서비스 개요

### 서비스 설명

**관심사와 지역에 맞는 모임을 찾고, 만들고, 참여하는 웹 플랫폼**입니다. 모임 목록·생성·상세, 참여와 찜, 리뷰, 카카오맵으로 보는 모임 장소, 카카오·구글 소셜 로그인, 게시판(커넥트), 마이페이지가 있습니다. 도메인 별로 나눠 병렬로 개발하였습니다.

프론트엔드 6명 팀에서 **모임 상세 페이지 도메인 전체, 프로젝트 초기 스캐폴딩, 에러 모니터링 연결**을 맡았습니다.

| 구분 | 기술 |
| --- | --- |
| Framework | Next.js 15.5 (App Router), React 19, TypeScript |
| 서버 상태 | TanStack Query v5 |
| 스타일 | Tailwind CSS 4, motion |
| 에러 모니터링 | @sentry/nextjs 10 |
| 테스트 | Jest 30, MSW 2, Testing Library |
| 문서화·컨벤션 | Storybook 10, ESLint, Prettier, Husky, commitlint, commitizen |
| 배포 | Vercel, GitHub Actions(pnpm) |
| 프로젝트 전체 스택 | Zustand 5, react-hook-form, zod |

### 서비스 구조

#### 전체 구조

![전체 구조도. 브라우저의 클라이언트 컴포넌트와 TanStack Query 캐시, Next 서버의 서버 컴포넌트·route handler·serverFetch, 백엔드 REST API, Sentry, Discord 채널의 연결을 보여 줍니다.](images/architecture.png)

**브라우저는 백엔드를 직접 부르지 않고 Next의 route handler(`/api/…`)를 거칩니다**. route handler와 서버 컴포넌트는 `serverFetch`로 백엔드를 부르고, 이 래퍼가 쿠키의 액세스 토큰을 붙이고 401이면 토큰을 재발급해 한 번 더 시도합니다. 5xx 응답은 `clientFetch`와 `serverFetch` 양쪽에서 Sentry로 보냅니다.

**설계 판단**

- **서버 컴포넌트는 BFF를 거치지 않습니다.** 서버 prefetch(`apis.server.ts`)는 `serverFetch`로 백엔드를 직접 부르고, 브라우저에서 부르는 `apis.ts`만 `/api/…` route handler를 거칩니다. 그래서 같은 데이터를 두 경로(서버·브라우저)로 받습니다.
- **QueryClient:** 서버는 요청마다 새로 만들고 브라우저는 하나만 유지합니다. (`getQueryClient`) 서버에서 만든 캐시를 하이드레이션으로 이어받으려면 요청 사이에 캐시가 섞이지 않아야 합니다.

#### 모임 상세 렌더링 흐름

![모임 상세 페이지 렌더링 흐름의 시퀀스 다이어그램. 사용자 요청, loading.tsx 스켈레톤 표시, 모임 정보 먼저 요청, 참가자·리뷰·관련 모임 동시 요청, dehydrate 후 HydrationBoundary로 전달, 섹션별 ErrorBoundary와 Suspense 순서입니다.](images/detail-rendering-flow.png)

**설계 판단**

- **모임 정보를 먼저 받는 이유:** 관련 모임 쿼리가 모임 정보의 `region`·`type`을 입력으로 받기 때문에, 이 쿼리는 병렬로 시작할 수 없습니다. 그래서 모임 정보를 먼저 받고, 나머지 3개를 `Promise.all`로 받습니다.
- **섹션 5개와 데이터 4개:** 소개·설명·지도·리뷰·관련 모임 5개 섹션이 모임 정보·참가자·리뷰·관련 모임 4개 데이터를 나눠 씁니다.
- **다시 시도:** `SectionErrorFallback`이 `resetErrorBoundary()`와 `router.refresh()`를 함께 호출합니다. 경계를 초기화하고 서버 컴포넌트도 다시 실행합니다.

#### 에러 모니터링 구조

![Sentry 에러 수집 및 Discord 알림 흐름. API 5xx 응답, 서버 컴포넌트·라우트 핸들러 예외, 클라이언트 렌더링 에러가 Sentry 이슈로 모이고, Alert 규칙이 webhook을 호출하면 HMAC 서명을 확인한 뒤 Issue API를 조회해 Discord로 보냅니다.](images/error-monitoring-flow.png)

**에러가 생기는 곳 3가지를 모두 Sentry로 모으고, Sentry의 알림을 자체 route handler가 받아 Discord 메시지로 바꿉니다**.

**설계 판단**

- **5xx만 수집:** `captureIfServerError`는 응답 상태가 500~599일 때만 이벤트를 만들고, 응답 객체는 그대로 돌려줍니다. 기존 에러 처리 흐름을 건드리지 않으려는 구조입니다. 4xx를 제외한 이유는 백엔드와 연관되어 있는 데이터만 수집하기 위해 제외했습니다.
- **환경별 샘플링:**
  - production은 트레이스를 10%만 보내고, 에러가 난 세션의 리플레이는 100% 남깁니다.
  - `sendDefaultPii: false`로 IP·쿠키 같은 개인 식별 정보를 자동으로 붙이지 않습니다.
- **광고 차단기 대비:** `tunnelRoute: "/api/monitoring"`으로 브라우저 요청을 자체 서버로 우회합니다.

## 내 담당

![프로젝트 구현 범위와 팀 코드 활용 관계. 내가 만든 부분(모임 상세 기능, Sentry → Discord, 초기 스캐폴딩, 공통 UI 일부)과 팀원이 만든 부분을 가져다 쓴 관계를 보여 줍니다.](images/ownership.png)

**모임 상세 도메인 전체와 프로젝트 공통 인프라 2개(스캐폴딩, 에러 모니터링)를 맡았습니다**.

### 진행한 일

1. **초기 스캐폴딩**
   - **프로젝트 초기 설정(ESLint·Prettier·Husky·commitlint·commitizen, 이슈·PR 템플릿, Storybook)을 첫 커밋에 넣었고**, `pre-commit` 테스트 훅과 CI는 이후 팀원이 더했습니다.
2. **모임 상세 페이지**
   - 소개·설명·지도·리뷰·관련 모임 **5개 섹션과 참여 취소 모달을 구현했습니다**.
   - 목데이터 레이아웃 → API 연동 → 섹션 경계·스켈레톤 → QA 반영 → 테스트
   - 이 도메인의 **테스트 15개 파일(케이스 약 120개)을 Jest·Testing Library·MSW로 작성했습니다**.
3. **서버 prefetch와 하이드레이션, 섹션별 로딩·에러 경계**
   - [문제 해결 ①](/portfolio/reboot/section-isolation) 참고
4. **참가자 무한 스크롤과 리뷰 커서 페이지네이션**
   - [문제 해결 ③](/portfolio/reboot/participants-cursor) 참고
5. **낙관적 업데이트**
   - `mutations.ts`의 참여·찜·참여 취소. **`onMutate`에서 진행 중인 쿼리를 취소하고 이전 값을 저장한 뒤 캐시를 먼저 바꾸고**, `onError`에서 이전 값으로 되돌리고, `onSettled`에서 모임 정보·참가자·목록·마이페이지 캐시를 무효화합니다.
6. **모임 수정 모달**
   - `EditFormDataProvider`(Context)에 입력을 두어, **탭을 바꿔도 값이 유지됩니다**(탭 컴포넌트는 전환할 때 언마운트됩니다).
   - 수정하기를 눌렀을 때 보이지 않는 탭에 오류가 있으면, 선언형 검증 배열(`EDIT_VALIDATIONS`, 기본 정보 → 일정 및 인원 순)에서 **첫 실패 항목의 메시지를 토스트로 보여주고 그 탭으로 이동합니다**. 오류는 한 번에 하나씩 안내합니다.
   - 탭 이동은 되는데 탭 표시가 따라오지 않던 문제는 **`PageTabs`에 `key`를 줘 다시 마운트하는 방식으로 풀었습니다**.
7. **카카오맵과 주소 복사**
   - SDK를 `next/script`의 `afterInteractive`로 불러 **첫 렌더를 막지 않습니다**.
   - 지도 초기화가 스크립트 로드 콜백(`onReady`)과 `useEffect` 두 곳에서 불리던 것을, 콜백에는 로드 완료 표시만 두고 **초기화는 `useEffect` 한 곳으로 모았습니다**.
   - 주소 복사 버튼은 클립보드에 복사한 뒤 토스트로 알립니다.
8. **에러 모니터링 인프라**
   - [문제 해결 ②](/portfolio/reboot/sentry-discord) 참고
9. **공통 UI 일부**
   - UI 컴포넌트·global css, 모임 상세 정보·참가자 UI, Tag/StatusLabel, CompactCard, CommentCards, Avatar 이미지 규격 수정

## 문제 해결

1. [한 API의 실패가 모임 상세 화면 전체를 막지 않도록, 서버에서 데이터를 미리 받아 넘기고 섹션마다 로딩·에러 경계 구분](/portfolio/reboot/section-isolation)
2. [Sentry Webhook Payload 구조 한계로 인한 Issue 집계 데이터 누락 해결](/portfolio/reboot/sentry-discord)
3. [참가자 목록이 첫 10명만 받아지던 문제를, route handler가 cursor를 백엔드로 전달하도록 고치고 무한 스크롤로 해결](/portfolio/reboot/participants-cursor)
