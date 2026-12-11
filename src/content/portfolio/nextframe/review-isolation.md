# 리뷰 API 실패가 페이지 전체로 번지지 않도록, 에러를 리뷰 섹션 안에서 처리하도록 변경

`TanStack Query` `useErrorBoundary` `Error Boundary` `React Router`

## 문제 정의

- 공연 상세 페이지는 공연 정보 영역과 하단의 리뷰 섹션으로 이루어지고, 두 영역은 서로 다른 API(공연 상세, 리뷰)를 따로 부릅니다.
- 라우터의 최상위 라우트에는 `errorElement`(ErrorBoundary)가 있어서, 렌더 중 던져진 에러는 상태 코드와 메시지만 보여 주는 화면으로 페이지 전체를 바꿉니다.
- **리뷰 섹션만 불러오지 못했는데 페이지 전체가 무너지고 `500 서버 오류`만 남는 문제**입니다. 기대 결과는 리뷰 영역에만 에러를 보여 주고 나머지는 유지하는 것이었습니다.

## 정보 수집

1. **리뷰 쿼리(`useReviews`)에 `useErrorBoundary: true`가 설정되어 있었습니다**. TanStack Query v4는 이 값이 `true`이면 쿼리가 error가 됐을 때 렌더 중에 에러를 던집니다.
2. 던져진 에러는 가장 가까운 에러 경계인 라우트 `errorElement`가 받아서, **공연 정보를 포함한 페이지 전체를 `오류 500` 화면으로 바꿨습니다**.
3. 그래서 `ReviewSection` 안의 `status === "error"` 분기(에러 문구)는 쿼리가 실패해도 화면에 나오지 못했습니다. 재현 테스트에서도 에러 문구 대신 라우트 에러 화면이 나왔습니다.

## 검증 및 조치

### 수정

```tsx
// 수정 전
// src/hooks/useReviews.ts
useErrorBoundary: true,

// src/components/performance/detail/review/ReviewSection.tsx (className·props 생략)
if (status === "loading") return <p>로딩 중</p>;
if (status === "error") {
	const code = error?.status as AppErrorCode | undefined;
	if (code) return <p>에러 발생: {statusMessage[code]}</p>;
	return <p>알 수 없는 오류가 발생했습니다.</p>;
}
return (
	<div>
		<p>리뷰</p>
		<div>{reviews && <ReviewList ... />}</div>
		<div>{isAuthenticated ? <ReviewForm ... /> : /* 로그인 안내 */}</div>
	</div>
);
```

```tsx
// 수정 후
// src/hooks/useReviews.ts
useErrorBoundary: false,

// src/components/performance/detail/review/ReviewSection.tsx (className·props 생략)
const renderReviewList = () => {
	if (status === "loading") return <div>리뷰를 불러오는 중입니다...</div>;

	if (status === "error") {
		const code = error?.status as AppErrorCode | undefined;
		return (
			<div>
				<p>
					{code
						? `리뷰를 불러오지 못했습니다. (${statusMessage[code]})`
						: "리뷰를 불러오는 도중 오류가 발생했습니다."}
				</p>
				<button onClick={() => window.location.reload()}>다시 시도</button>
			</div>
		);
	}

	if (Array.isArray(reviews) && reviews.length > 0) return <ReviewList ... />;

	return <div>아직 등록된 리뷰가 없습니다. 첫 번째 리뷰를 작성해보세요!</div>;
};

return (
	<div>
		<p>리뷰</p>
		<div>{renderReviewList()}</div>
		<div>{isAuthenticated ? <ReviewForm ... /> : /* 로그인 안내 */}</div>
	</div>
);
```

- **`useErrorBoundary: false`로 바꿔 리뷰 쿼리의 에러를 라우트로 올리지 않고** `status`·`error`로 받습니다.
- 에러일 때 컴포넌트 전체를 `<p>` 한 줄로 바꾸던 조기 `return`을, **목록 자리에서만 분기하는 `renderReviewList()`로 바꿨습니다**. 리뷰 제목과 작성 영역(비로그인이면 로그인 안내)은 어떤 상태에서도 그대로 남습니다.
- 에러 문구는 상태 코드가 있으면 `리뷰를 불러오지 못했습니다. (서버 내부 오류)`처럼 코드별 문구를 붙이고, "다시 시도"는 페이지를 새로고침합니다.
- 리뷰가 없을 때는 안내 문구를 추가했습니다. 수정 전에는 빈 영역만 남았습니다.

### 검증

- 수정 당시: 테스트 계획에 "리뷰 API 실패(mock 강제 실패) 시 UI 붕괴 방지 확인"과 "로딩·에러·빈 상태별 UI 렌더링 확인"이 체크되어 있습니다.
- 이번에 다시 확인: 실제 `PerformanceDetailPage`·`useReviews`·`apiClient`·라우트 `errorElement`를 그대로 쓰고 `fetch`만 가짜로 두어(공연 상세 200, 리뷰 500, 재시도 없음), 수정 전·후 코드를 각각 렌더링했습니다. 수정 전 코드에서 `useErrorBoundary`만 `false`로 바꾼 경우도 함께 돌렸습니다.

## 확인 및 결과

수정 전 코드는 공연 정보까지 사라지고 라우트 에러 화면(`오류 500`)이 나왔고, `useErrorBoundary`만 `false`로 바꾼 경우는 공연 정보는 남았지만 리뷰 제목이 사라지고 리뷰 영역에는 한 줄 문구만 나왔으며, 수정 후 코드는 공연 정보와 리뷰 제목이 남고 리뷰 영역에만 에러 문구와 "다시 시도"가 보였습니다.

**`useErrorBoundary`를 끄는 변경과 섹션 안에서 나눠 그리는 변경이 둘 다 있어야 의도한 화면이 됩니다**. 앞의 것만 바꾸면 페이지는 남지만 에러 때 리뷰 섹션이 한 줄 문구로 바뀌어 제목과 작성 영역이 사라집니다.

| 구분 | 내용 |
| --- | --- |
| Before | 리뷰 API가 실패하면 공연 정보를 포함한 페이지 전체가 `오류 500` 화면으로 바뀌었고, 리뷰가 없을 때는 안내 없이 빈 영역이었습니다. |
| After | 리뷰 API가 실패해도 공연 정보와 리뷰 제목은 그대로이고, 리뷰 영역에만 에러 문구와 "다시 시도"가 보입니다. 로딩과 빈 목록도 각각 안내 문구로 나뉩니다. |
