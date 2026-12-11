# 흩어진 fetch 호출을 공통 API 클라이언트로 모으고, 실제 응답에 맞춰 단계별로 보완

`TypeScript` `Generic` `fetch` `Bearer 토큰` `HTTP 상태 코드`

## 문제 정의

- 처음에는 API 파일마다 `fetch`를 직접 부르고, 실패하면 `if (!res.ok) throw new Error("공연 목록을 불러오지 못했습니다.")`처럼 파일마다 다른 고정 문구를 던졌습니다. **에러에는 상태 코드가 없었습니다**.
- 로그인·내 정보 API만 다른 팀원이 만든 `authFetch`(Authorization 헤더 자동 첨부, 메시지만 담은 에러)를 사용했습니다.

## 검증 및 조치

### 단계별 변화

| 단계 | 변화 | 계기 |
| --- | --- | --- |
| 1. 공통 클라이언트 도입 (2025-09-01) | `requestJSON` 하나로 호출을 모으고 응답 타입을 제네릭으로 받습니다. 400·401·404·500을 `status`가 달린 에러와 문구로 바꾸고, 401이면 호출부가 넘긴 콜백을 부릅니다. | 공연 도메인 리팩토링에서 "각 상황에 맞는 예외 처리"를 추가 |
| 2. 인증 (2025-09-04) | `withAuth` 옵션과 `publicJSON`·`authedJSON`을 추가했습니다. 토큰이 있으면 `Authorization: Bearer`를 붙이고, 401이면 저장된 토큰을 지웁니다. 로그인 API도 이 클라이언트로 옮겼고 기존 `authFetch`는 쓰이지 않게 됐습니다. | OAuth Bearer 토큰 인증 구현 |
| 3. 성공 판정 (2025-10-23) | 성공 조건을 `res.status !== 200`에서 `!res.ok`(2xx)로 바꿨습니다. 앞의 조건은 200만 성공으로 보기 때문에 201이 실패로 분류됐습니다. | 카카오 로그인이 201과 정상 JSON을 돌려주는데 "로그인에 실패했습니다" 알림이 뜸 |
| 4. 403 (2025-11-20) | 403을 `status`와 "권한 없음" 문구로 던지게 했습니다. | 예매하지 않은 사용자가 리뷰를 쓰면 403이 오는데 화면에 아무 안내가 없음 |

### 코드

```ts
// 수정 전: src/api/performance.ts
const fetchPerformances = async (page: number) => {
	const res = await fetch(`/performances?page=${page}&size=10`, {
		method: "GET",
		headers: {
			"Content-Type": "application/json",
		},
	});

	if (!res.ok) throw new Error("공연 목록을 불러오지 못했습니다.");
	return res.json();
};
```

```ts
// 2025-11 기준: src/lib/apiClient.ts (일부 생략)
export default async function requestJSON<T>(
	url: string,
	opts: Options = {}
): Promise<T> {
	const { withAuth = true, headers: userHeaders, ...rest } = opts;

	const headers = new Headers(userHeaders);

	if (withAuth) {
		const token = localStorage.getItem("accessToken");
		if (token && !headers.has("Authorization")) {
			headers.set("Authorization", `Bearer ${token}`);
		}
	}

	const res = await fetch(url, { ...rest, headers });

	const body = await res.json();

	if (!res.ok) {
		switch (res.status) {
			case 401:
				localStorage.removeItem("accessToken");
				throw makeError(401, statusMessage[401]);
			case 400:
			case 403:
			case 404:
			case 500: {
				const msg = statusMessage[res.status as AppErrorCode];
				throw makeError(res.status, msg);
			}
			default:
				throw new Error(`Http Error: ${res.status}`);
		}
	}
	return body as T;
}

// 호출부: src/api/seats.ts
return authedJSON(`${apiUrl}/api/v1/stadiums/${id}/seat-definitions`, {
	method: "GET",
	credentials: "include",
	headers: {
		"Content-Type": "application/json",
		accept: "application/json",
	},
});
```

## 확인 및 결과

각 단계의 `apiClient.ts`를 커밋에서 꺼내 같은 가짜 응답(`fetch`만 가짜)으로 실행했습니다. 파일별 `fetch` 단계는 공통 코드가 없어 같은 방식으로 실행할 수 없어서 제외했습니다. **응답마다 값이 바뀌는 칸이 단계별 변화와 일치했고**, 2025-11 기준으로 **`src/api`의 API 호출 파일 10개가 모두 이 클라이언트를 거칩니다**.

| 구분 | 내용 |
| --- | --- |
| Before | API 파일마다 `fetch`와 고정 문구 에러가 따로 있어서 상태 코드로 실패를 구분할 수 없었고, 로그인 API만 별도 클라이언트를 썼습니다. |
| After | API 호출이 `requestJSON` 하나를 지나고, 400·401·403·404·500은 `status`로 구분합니다. 인증은 `publicJSON`·`authedJSON`으로 나뉘고, 응답에서 드러난 문제(201, 403)는 이 한 곳만 고쳐 해결했습니다. |
