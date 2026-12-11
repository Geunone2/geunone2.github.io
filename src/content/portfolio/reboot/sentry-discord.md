# Sentry Webhook Payload 구조 한계로 인한 Issue 집계 데이터 누락 해결

`Sentry` `Next.js Route Handler` `HMAC` `Discord Webhook` `ngrok`

## 문제 정의

### 알림에서 집계 정보가 비어 있었다.

Sentry에서 발생한 에러를 Discord로 빠르게 공유하기 위해 웹훅 기반 알림 기능을 구현하였습니다. 이때 단순히 에러 제목만 전달하는 것이 아니라, 실제 운영에서 바로 판단에 도움이 되는 정보까지 함께 전달하고자 하였습니다.

예를 들어 다음과 같은 정보입니다.

- 해당 에러가 지금까지 몇 번 발생했는지
- 최초 발생 시각이 언제인지

그런데 실제로 Discord 알림을 확인해보니, 에러 제목이나 레벨과 같은 기본 정보는 표시되었지만, **정작 운영 판단에 필요한 집계 정보들은 비어 있거나 표시되지 않는 문제가 있었습니다**.

즉, 의도했던 알림 형태는 다음과 같았습니다.

- 에러 제목
- 레벨
- 발생 횟수
- 최초 발생 시각

하지만 실제로는 발생 횟수, 최초 발생 시각이 누락된 상태로 알림이 전송되고 있었습니다.

![Discord로 전달된 Sentry 알림. 에러 제목, 원인, 발생 위치, 태그, 환경, 릴리즈는 표시되지만 발생 횟수와 최초 발생 시각이 없습니다.](images/discord-before.png)

### 두 번째 문제: Issue API 호출이 403으로 막혔다.

`fetchIssueData`를 구현한 뒤, issue API가 정상적으로 응답하는지 확인해보았습니다. 그런데 예상과 달리 API 응답이 성공하지 않았고, **403 Forbidden 오류가 발생하였습니다**.

이 오류는 단순히 URL이 틀렸거나 요청 형식이 잘못된 것이 아니라, **인증은 되었지만 해당 작업을 수행할 권한이 없다는 의미**입니다. 즉, API 요청 자체는 Sentry에 도달했지만, 사용한 토큰이 issue 조회 권한을 가지고 있지 않았던 것입니다.

## 정보 수집

### 실제 webhook payload 구조 확인

이 문제를 정확히 해결하려면 먼저 **Sentry가 webhook으로 실제 어떤 데이터를 보내고 있는지**를 확인해야 했습니다.

이를 위해 개발 환경에서 ngrok을 사용하여 외부에서 들어오는 Sentry webhook 요청을 직접 수신하고, 대시보드 및 요청 본문(payload)을 확인하였습니다.

확인 결과, `event_alert` 타입 webhook의 payload에는 `body.data.event` 안에 **이벤트 자체에 대한 기본 정보들만 들어 있었습니다**. 반면, 제가 Discord 메시지 안에 넣고자 했던 `count`, `firstSeen` 등과 같은 값은 포함되어 있지 않았습니다.

payload를 조금 더 자세히 살펴보던 중, 직접 집계 데이터는 없지만 대신 **issue를 식별할 수 있는 값이 포함되어 있다는 점을 발견합니다**. 그 값은 `data.event.issue_id`입니다. 이 `issue_id`는 해당 이벤트가 어떤 issue에 속해 있는지를 나타내는 식별자입니다.

### 기존 토큰의 용도와 권한 범위

당시에는 이미 프로젝트에서 사용 중이던 `SENTRY_AUTH_TOKEN` 환경변수가 있었기 때문에, 이를 그대로 재사용하였습니다. 이 토큰은 원래 `next.config.ts`에서 소스맵 업로드를 위해 사용하던 토큰이었습니다.

Sentry의 토큰 종류를 확인해보니, 다음과 같이 목적과 권한 범위가 구분되어 있었습니다.

**1) Organization Token**

- 주로 CI/CD 환경에서 사용됩니다.
- 소스맵 업로드, 릴리즈 생성 등 자동화 작업에 적합합니다.
- 지원 스코프가 제한적이며, 대표적으로 `org:ci` 중심입니다.

**2) User Auth Token (Personal Token)**

- 사용자 개인 기준으로 발급하는 토큰입니다.
- 보다 세분화된 권한 설정이 가능합니다.
- `issue:read` 같은 issue 조회 권한을 부여할 수 있습니다.

## 가설 설정

- 처음에는 코드 상의 처리 로직이 잘못되었거나, 특정 필드 경로를 잘못 참조하고 있다고 생각하였습니다.
- 처음에는 "어차피 Sentry 인증 토큰이니 API 조회에도 사용할 수 있겠지"라고 생각하였지만, 실제로는 그렇지 않았습니다.

## 검증 및 조치

### 첫 번째 원인: payload에 집계 데이터가 없다.

문제의 핵심은 코드 로직 단순 실수가 아닌, **애초에 `event_alert` payload 자체에 `issue` 집계 데이터가 포함되어 있지 않다는 점이었습니다**.

기존 코드에서 `body.data.issue` 또는 그와 유사한 위치의 집계 데이터를 찾고자 했지만 실제로는 해당 필드가 존재하지 않았기 때문에 결과적으로 `undefined`로 처리될 수 밖에 없었습니다.

정리하면 첫 번째 원인은 다음과 같습니다.

> `event_alert` webhook엔 이벤트 정보는 전달하지만, issue 수준의 집계 데이터까지 함께 보내주지 않는다.

### `issue_id`로 issue 상세 정보를 다시 조회

webhook payload 안에 집계 정보가 없더라도, **`issue_id`를 이용하여 Sentry의 별도 API를 통해 해당 issue 상세 정보를 다시 조회할 수 있습니다**. 이 시점에서 해결 방향이 정해졌습니다.

- 기존 방식:
  - webhook payload만으로 Discord 메시지에 필요한 모든 정보를 구성하고자 했습니다.
- 변경 방식:
  - webhook payload에서 `issue_id`를 추출
  - 해당 `issue_id`로 Sentry REST API를 호출
  - issue 단위 집계 데이터 조회
  - 조회한 값을 Discord 메시지에 반영

**즉, webhook 단순 처리 방식에서, webhook + 추가 API 조회 방식으로 구조를 바꾸는 방향으로 정했습니다.**

이후, `fetchIssueData` 함수를 구현하여, webhook 요청이 들어왔을 때 `issue_id`가 존재하면 Sentry API를 호출하도록 구성했습니다.

```ts
const issueId = body?.data?.event?.issue_id;
if (issueId) {
	const issueData = await fetchIssueData(String(issueId));
	if (issueData) {
		counts = {
			count: issueData.count ? String(issueData.count) : undefined,
			firstSeen: compactDate(issueData.firstSeen),
			// 집계 데이터 확인 후, 필요한 필드만 가져오기
		};
	}
}
```

이 구조의 장점은 명확합니다.

- webhook payload는 이벤트 발생 사실을 빠르게 전달하는 역할을 합니다.
- `issue_id`는 추가 조회를 위한 연결 고리 역할을 합니다.
- 실제 집계 데이터는 별도의 `issue` API에서 조회하여 보완합니다.

### 두 번째 원인: 소스맵용 토큰에는 issue 조회 권한이 없다.

기존에 사용하던 토큰은 **Organization Token**이었고, 이 토큰은 소스맵 업로드에는 적합했지만, **issue API를 조회하는 데 필요한 `issue:read` 권한은 제공하지 않았습니다**.

즉, 두 번째 원인은 다음과 같습니다.

> 소스맵 업로드용으로 사용하던 Organization Token을 issue 조회 API에도 그대로 사용했기 때문에 권한 부족으로 403 오류가 발생하였습니다.

이 문제를 해결하기 위해 Sentry에서 새 토큰을 발급받았습니다. issue 조회가 가능하도록 적절한 권한을 포함한 **User Auth Token**을 생성하였고, 기존 환경변수에 설정된 토큰을 새 토큰으로 교체하였습니다. 이후 다시 동일한 API를 호출해보니, **정상적으로 issue 데이터가 응답되었습니다**.

이 과정을 통해 다음과 같은 데이터를 가져올 수 있게 되었습니다.

- count
- firstSeen
- lastSeen
- 필요 시 userCount 등 추가 정보

이제 webhook payload의 한계를 별도 API 조회로 보완할 수 있게 되었고, Discord 메시지에도 원하는 집계 정보를 함께 포함할 수 있게 되었습니다.

## 확인 및 결과

최종적으로는 Discord에서 에러 발생 시, 단순히 에러 제목만 전달받는 수준이 아니라 **운영 관점에서 바로 활용 가능한 정보까지 포함된 알림을 수신할 수 있게 되었습니다**.

즉, 알림 메시지에 다음과 같은 정보가 함께 표시되도록 개선하였습니다.

![개선 후 Discord 알림. 에러 제목, 원인, 발생 위치, 환경, 릴리즈에 더해 발생 횟수와 최초 발생 시각이 표시됩니다.](images/discord-after.png)

- 에러 제목
- 에러 레벨
- 발생 횟수
- 최초 발생 시각
- 그 외 issue 기준으로 확인 가능한 추가 정보

이전에는 "에러가 발생했다"는 사실만 알 수 있었다면, 개선 이후에는 "이 에러가 **얼마나 자주 발생하고 있으며, 얼마나 누적되었는지**"까지 한 번에 파악할 수 있게 되었습니다.
