# NextFrame(좌석 예매 및 결제 서비스) 2025.05~2025.12

Github 링크: [https://github.com/orgs/next-frame-lab/repositories](https://github.com/orgs/next-frame-lab/repositories)

> 한 줄 소개: 공연 일정 조회부터 좌석 선택, 결제, QR 티켓 발급까지 제공하는 예매 플랫폼

## 서비스 개요

### 서비스 설명

**공연 일정을 조회하고, 좌석을 골라 예매하고, 결제까지 이어지는 웹 예매 서비스**입니다. 공연 목록(무한 스크롤)·상세·리뷰, 카카오 로그인, 좌석 선택, Toss 결제, 마이페이지가 있고, 성인 전용 공연에는 성인 인증 모달이 뜹니다.

프론트엔드 2명 · 백엔드 2명 팀에서 **공통 API 클라이언트와 API 연동, 좌석 예매 도메인, 결제(Toss) 연동, 테스트 환경, CI/CD 워크플로우**를 맡았습니다.

| 구분 | 기술 |
| --- | --- |
| Framework | React 18, TypeScript 5.8, Vite 7, React Router 7 |
| 서버 상태 | TanStack Query v4 |
| 스타일 | Tailwind CSS 4 |
| 외부 연동 | Toss Payments SDK 2, Kakao JavaScript SDK |
| 테스트 | Jest 30, ts-jest, Testing Library, MSW 2(개발 중 API 모킹) |
| 배포 | GitHub Actions(pnpm 10), SSH 배포 |
| 프로젝트 전체 스택 | Zustand 5, ESLint 9, Prettier |

### 서비스 구조

#### 전체 구조

화면은 훅·API 함수·공통 클라이언트를 거쳐 백엔드를 부릅니다. **모든 API 호출은 `lib/apiClient.ts`의 `requestJSON` 하나를 지납니다**. 그림에서 파란색이 직접 만든 부분입니다.

![서비스 아키텍처. React Router와 RouteGuard, 브라우저의 화면과 Zustand authStore·TanStack Query, 도메인별 API 함수, 공통 apiClient, 그리고 Kakao 로그인·Toss 결제창·공연·예매 API·결제 API의 연결을 보여 줍니다.](images/architecture.png)

- **화면:**
  - 페이지는 React Router로 나뉩니다. `RouteGuard`가 `public`(로그인 상태면 `/`로)과 `private`(비로그인이면 `/login`으로)을 가르고, 좌석 선택·결제 화면은 헤더·푸터 없는 전체 화면입니다.
- **상태:**
  - 서버에서 받는 데이터는 TanStack Query, 로그인 사용자 정보는 Zustand에 둡니다. 쿼리 키는 `api/queryKeys.ts`의 팩토리 한 곳에서 관리합니다.
- **공통 API 클라이언트:**
  - `publicJSON`(토큰 없음)과 `authedJSON`(액세스 토큰을 `Authorization` 헤더에 붙임)이 `requestJSON` 하나를 부릅니다.
  - 응답이 400·401·403·404·500이면 `status`가 달린 에러를 던지고, 401이면 저장된 액세스 토큰도 지웁니다. 본문이 비어 있으면 `null`을 돌려줍니다.

**설계 판단**

- **인증 여부는 호출 이름으로 드러냅니다:**
  - API 함수는 `publicJSON`과 `authedJSON` 중 하나만 고르고, `Authorization` 헤더를 직접 다루지 않습니다.
- **에러는 화면 단위로 받습니다:**
  - 라우트 `errorElement`(`ErrorBoundary`)는 `status`가 404면 NotFoundPage, 그 외에는 "오류"와 상태 코드·메시지를 보여 줍니다.
  - 리뷰·공연 상세·좌석 쿼리는 `useErrorBoundary: false`로 두어 라우트 에러 화면으로 넘기지 않습니다. 리뷰 섹션은 loading·error·empty를 섹션 안에서 직접 그립니다. ([문제 해결 ②](/portfolio/nextframe/review-isolation) 참고)

#### 예매~결제 흐름

![좌석 선택 및 결제 흐름의 시퀀스 다이어그램. 회차 선택, 좌석 배치와 좌석 상태 조회, 대기 화면, 좌석 선택(최대 4석), 예매 요청, 결제 요청, 성공 주소에서 결제 승인 요청, 성공·실패 화면 순서입니다.](images/booking-payment-flow.png)

좌석 선택 화면은 공연 상세에서 넘겨받은 값(공연, 회차, 구역별 가격, 경기장)으로 좌석 배치와 좌석 상태를 받고, **예매 요청 뒤에는 응답을 들고 결제 화면으로 이동합니다**.

**설계 판단**

- **좌석 배치와 좌석 상태를 따로 받아 합칩니다:**
  - 배치(`seatKeys.definitions`, 경기장 기준)는 바뀌지 않는 정보라 `staleTime: Infinity`로 캐시하고, 상태(`seatKeys.states`, 회차 기준)는 창에 돌아올 때 다시 받습니다(`refetchOnWindowFocus`). 두 응답을 `CombineSeatsWithState`로 합쳐 그립니다.
- **선택 규칙:**
  - 최대 4석(`useSeatReservation`), 잠긴 좌석(`isLocked`)은 선택할 수 없고, 금액은 선택한 좌석의 구역별 가격을 더해 구합니다(`calculateTotalPrice`).
- **대기 화면:**
  - 화면 단의 카운트다운입니다. 좌석 정보를 받는 데 걸린 시간만큼 보여 주고, 새로고침이 아닌 진입이면 매번 다시 거치면서 선택한 좌석을 초기화합니다.
- **결제창에는 예매 응답의 값을 넘깁니다:**
  - 결제 요청의 `orderId`와 `amount`는 화면에서 다시 계산하지 않고 예매 응답의 예매 번호와 총 금액을 씁니다.
- **결제 승인은 성공 주소에서 합니다:**
  - Toss가 돌려보낸 `orderId`·`amount`·`paymentKey`가 하나라도 없으면 실패 화면으로 보내고, 있으면 결제 API에 승인을 요청합니다. 응답의 `code`와 형식을 확인한 뒤에만 성공 화면을 보여 줍니다.

#### 빌드 환경 변수 흐름

![운영 환경 CI/CD 파이프라인. main으로 가는 PR에서 production-ci가 값 확인, 빌드, 테스트, 산출물 검증을 순서대로 하고, PR 병합 뒤 main에 push하면 production-cd가 같은 Secrets로 빌드해 SSH로 서버에 반영합니다.](images/ci-cd-pipeline.png)

프런트엔드는 정적 파일로 배포해서 서버 주소와 외부 서비스 키가 빌드할 때 번들에 문자열로 들어갑니다. 그래서 **CI가 "값이 번들에 실제로 들어갔는가"를 산출물에서 확인합니다**.

- **빌드 때 치환:**
  - `vite.config.ts`가 `VITE_` 값을 읽어 `process.env.<이름>`을 문자열로 바꾸는 `define`을 만듭니다. 코드는 `process.env.<이름>`만 읽습니다.
- **CI(main으로 가는 PR):**
  - 필수 값 5개가 비어 있지 않은지 → 빌드 → 테스트 → `dist/assets/*.js`에 각 값이 들어 있는지 순서로 확인합니다. 실패하면 어느 값인지 이름만 출력하고 값은 출력하지 않습니다.
- **CD(main push):**
  - 같은 Secrets로 빌드해 SSH로 서버에 반영하고, 값 검증은 하지 않습니다. 검증을 CI에 둔 과정은 [문제 해결 ①](/portfolio/nextframe/env-bundle-check)에서 다룹니다.

## 내 담당

프론트엔드의 **공통 API 클라이언트, 좌석 예매 도메인, 결제 연동, 테스트 환경, CI/CD 워크플로우**를 맡았습니다.

로그인·인증 상태, 라우터 가드, 전역 레이아웃, 쿼리 키 팩토리와 타입 분리, Recoil에서 Zustand로의 전환은 다른 프론트엔드 팀원이 맡았습니다.

### 진행한 일

1. **공통 API 클라이언트**
   - **파일마다 `fetch`와 에러 문구가 제각각이던 호출을 `requestJSON` 하나로 모았습니다**. 제네릭 응답 타입, 인증 옵션(`publicJSON`·`authedJSON`), 상태 코드를 `status`로 실은 에러, 401일 때 토큰 삭제, 빈 본문 처리를 넣었습니다.
   - 공연·예매·결제 API 호출 함수를 이 위에 작성했습니다.
   - 카카오 로그인이 성공 응답으로 201을 돌려주는데 실패로 처리되던 조건(`status !== 200`)을 `!res.ok`로 고쳤고, 403(예매하지 않은 사용자의 리뷰 작성)에는 안내 화면을 붙였습니다.
   - 단계별 변화는 [문제 해결 ③](/portfolio/nextframe/api-client)을 참고해 주세요.
2. **좌석 예매 도메인**
   - 공연 일정 달력, 구역 선택 모달, 좌석 배치, 선택 좌석 정보, 예매하기 버튼으로 이루어진 **좌석 선택 화면을 구현했습니다**.
   - 경기장 단위 좌석 배치와 회차 단위 좌석 상태를 따로 받아 id로 합치고, 구역별 가격으로 합계를 계산하고, 최대 4석까지 고르는 훅을 만들었습니다.
   - 대기 화면(카운트다운)을 만들었고, 새로고침하면 건너뛰고 다른 진입은 다시 거치며 선택 좌석을 초기화하도록 고쳤습니다.
   - 예약 API 경로 오타와 좌석 예매 화면의 스케줄 ID 로드 오류를 고쳤습니다.
3. **결제(Toss) 연동**
   - **Toss 결제창 연동(SDK 로드, 결제 요청, 중복 클릭을 막는 1초 디바운스)을 구현했습니다**.
   - 예매 정보를 보여 주는 결제 화면과, 성공 주소에서 결제 승인을 요청하고 응답을 확인해 성공·실패 화면으로 나누는 흐름을 구현했습니다.
4. **테스트 환경**
   - Jest 설정(`jest.config.ts`, `setupTests.ts`)을 처음 만들었고, **공연 상세·목록, 좌석 예매, 공통 UI, 훅, 유틸 테스트 21개 파일을 작성했습니다**. PR마다 CI에서 `pnpm test:ci`로 실행합니다.
   - MSW는 개발 서버에서 백엔드 없이 API를 흉내 내는 용도(브라우저 워커)로 넣었고 `ENABLE_MSW`로 켜고 끕니다. Jest 테스트는 MSW를 쓰지 않습니다.
5. **CI/CD 워크플로우**
   - **GitHub Actions 3개를 작성했습니다**. `preview-ci`(develop으로 가는 PR)는 린트·포맷, 타입 검사, 빌드, 테스트를, `production-ci`(main으로 가는 PR)는 환경 변수 값 확인, 빌드, 테스트, 산출물 검증을, `production-cd`(main에 push)는 빌드한 파일을 SSH로 서버에 반영하는 일을 합니다.
   - 환경 변수가 번들에 들어가도록 주입 방식을 바꾸고, **값이 번들에 들어갔는지를 CI에서 검사했습니다**. 과정은 [문제 해결 ①](/portfolio/nextframe/env-bundle-check)을 참고해 주세요.
6. **리뷰 섹션 장애 격리**
   - 리뷰 API가 실패해도 공연 상세 페이지가 에러 화면으로 바뀌지 않도록, **리뷰 섹션 안에서 loading·error(다시 시도)·empty 화면을 나눠 그렸습니다**. [문제 해결 ②](/portfolio/nextframe/review-isolation)를 참고해 주세요.
7. **공연 목록·성인 인증**
   - **공연 목록의 무한 스크롤 컴포넌트와 성인 전용 공연 인증 모달을 구현했습니다**.
8. **협업**
   - **프론트엔드 팀원의 PR 9건에 리뷰를 남겼습니다**. ESLint 규칙 준수, 시맨틱 태그(`<a>` 대신 `<button>`), 디렉터리·컴포넌트 구조(중복 `pages` 폴더, 헤더·푸터 분리), 목 데이터·MSW 핸들러 위치를 짚었습니다.
   - **제 PR은 38건이 병합됐고**, 팀원 리뷰와 자동 코드 리뷰(Copilot, Gemini)를 받아 '코드 리뷰 반영' 커밋을 13건 남겼습니다.

## 문제 해결

1. [환경 변수가 빌드 결과물에 들어가지 않은 채 배포되는 일을 막기 위해, 값을 번들에 넣는 방식을 고치고 CI에서 빌드 산출물을 검사하도록 변경](/portfolio/nextframe/env-bundle-check)
2. [리뷰 API 실패가 페이지 전체로 번지지 않도록, 에러를 리뷰 섹션 안에서 처리하도록 변경](/portfolio/nextframe/review-isolation)
3. [흩어진 fetch 호출을 공통 API 클라이언트로 모으고, 실제 응답에 맞춰 단계별로 보완](/portfolio/nextframe/api-client)
