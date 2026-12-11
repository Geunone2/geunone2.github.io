# 참가자 목록이 첫 10명만 받아지던 문제를, route handler가 cursor를 백엔드로 전달하도록 고치고 무한 스크롤로 해결

`TanStack Query` `useSuspenseInfiniteQuery` `커서 기반 페이지네이션` `Next.js Route Handler(BFF)`

## 문제 정의

백엔드는 참가자를 10명씩 커서 방식으로 끊어 주는데, **계속 첫 10명만 받아졌습니다**.

## 정보 수집

`useSuspenseQuery`로 `/participants`를 한 번 요청했고, **route handler는 쿼리 파라미터를 읽지 않았습니다**. 그래서 커서를 붙여 요청해도 백엔드는 항상 첫 페이지(10명)를 돌려줬습니다.

## 검증 및 조치

- 전달: route handler가 `cursor` 쿼리를 읽어 백엔드 URL에 붙입니다.
- 조회: `useSuspenseInfiniteQuery`와 `getNextPageParam`(`hasMore`가 false면 중단, 아니면 `nextCursor`)으로 전환했습니다.
- 화면: 드롭다운의 스크롤 컨테이너에 `scroll` 리스너를 걸어, **끝에서 10px 안에 닿으면 `fetchNextPage`를 호출합니다**.
- 방어: 페이지 경계에서 같은 참가자가 두 번 나올 수 있어 **`Set`으로 id 중복을 제거합니다**.
- 같은 커서 API 위에서 리뷰는 페이지 번호 UI가 필요해 `useCursorPagination`(리뷰 섹션 전용 훅)으로 번호와 커서를 이어 줍니다.

## 확인 및 결과

| 구분 | 내용 |
| --- | --- |
| Before | 참가자를 한 번만 조회해 첫 페이지만 보여 줬습니다. 클라이언트와 route handler 모두 커서를 다루지 않았습니다. |
| After | 드롭다운 스크롤 끝에서 다음 페이지를 이어 받고, id 중복을 제거합니다. route handler가 `cursor`를 백엔드로 전달합니다. |
