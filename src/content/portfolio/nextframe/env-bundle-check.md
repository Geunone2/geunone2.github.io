# 환경 변수가 빌드 결과물에 들어가지 않은 채 배포되는 일을 막기 위해, 값을 번들에 넣는 방식을 고치고 CI에서 빌드 산출물을 검사하도록 변경

`GitHub Actions` `Vite` `loadEnv` `define` `GitHub Secrets`

## 문제 정의

- 프런트엔드는 정적 파일로 배포해서 서버 주소와 외부 서비스 키가 빌드할 때 번들에 문자열로 들어갑니다. **값이 빠져도 빌드와 테스트는 성공하고, 배포한 앱의 요청 주소만 `undefined/api/...`가 됩니다**.
- **첫 배포 뒤 앱이 백엔드 API를 부르지 못했고 데이터가 보이지 않았습니다**.

## 정보 수집

당시 Actions 실행 기록이 남아 있지 않아서, 원인은 워크플로우·코드의 변경 이력과, 수정 직전 커밋을 같은 방식으로 빌드한 결과로 확인했습니다.

### 원인은 세 가지였습니다.

| 원인 | 확인 방법 | 내용 |
| --- | --- | --- |
| CD가 값을 넘기지 않음 | 워크플로우 이력 | CD의 빌드 스텝에 `VITE_*`를 넘기는 `env:`가 없었고, 환경 변수 전달은 이후에 추가됐습니다. |
| 값이 있어도 번들에 안 들어감 | 수정 직전 커밋을 더미 값으로 빌드 | 백엔드 주소를 읽던 `getEnvVar`가 `process.env[key]`처럼 키를 변수로 넘기는 방식이라 Vite가 치환하지 못했습니다. 더미 값 5개를 넣고 빌드했는데도(빌드는 성공) 번들에는 백엔드 주소 2개가 0곳이었습니다. |
| 읽는 이름이 다름 | 소스 비교 | 카카오 리디렉트 값을 `VITE_KAKAO_REDIRECT_URI`라는 다른 이름으로 읽고 있었습니다. |

`import.meta.env.VITE_*`로 정적으로 읽던 Toss·Kakao JS 키는 번들에 들어갔습니다. **같은 빌드 안에서도 값마다 들어가는 쪽과 아닌 쪽이 갈렸습니다**.

## 검증 및 조치

### 값을 번들에 넣는 방식 고치기

- 첫 배포 당일, `import.meta.env`가 적용되지 않는 문제가 있었습니다. 당시에는 이유를 알지 못해서 `process.env[key]`를 읽는 `getEnvVar`로 우회했습니다. 오류는 사라졌지만 **Vite 빌드는 이 접근을 치환하지 못해서 값이 번들에 들어가지 않았습니다**.

```ts
// 수정 전: src/utils/env.ts
export default function getEnvVar(key: keyof ImportMetaEnv): string | undefined {
	return process.env[key];
}
// API 파일
const VITE_BACKEND_SRT_API = getEnvVar("VITE_BACKEND_SRT_API");
```

```ts
// 수정 후: API 파일
const apiUrl = process.env.BACKEND_SRT_API;

// vite.config.ts
const env = loadEnv(mode, process.cwd());
const processEnv = Object.keys(env)
	.filter((key) => key.startsWith("VITE_"))
	.reduce((acc, key) => {
		acc[`process.env.${key.replace(/^VITE_/, "")}`] = JSON.stringify(env[key]);
		return acc;
	}, {} as Record<string, string>);
// ... define: processEnv
```

- **`getEnvVar`를 지우고 API 파일이 `process.env.<이름>`을 정적으로 읽게 했습니다**. `vite.config.ts`가 `VITE_` 값을 읽어 `process.env.<이름>`을 문자열로 바꿉니다.
- 카카오 리디렉트 값은 `process.env.KAKAO_REDIRECT_KEY`로 읽게 해서 CI·CD가 넘기는 값과 이름을 맞췄습니다.
- 같은 수정에서 공연 목록 조회의 `page`·`size`(0부터 시작, 32개) 불일치도 고쳤습니다. 환경 변수와는 별개의 문제입니다.

### 검증을 어디에 둘 것인가: CD에서 CI로

- 고친 뒤에도 "값이 번들에 들어갔는가"를 확인하는 곳이 없었습니다. 배포 환경에서 오류가 나지 않게 하려고 먼저 CD에 환경 변수 전달과 검증 스텝을 넣었습니다.
- 얼마 뒤 CD가 `VITE_TOSS_CLIENT_KEY is empty value`로 실패했습니다. 환경 변수가 빌드 스텝에만 걸려 있고 검증 스텝에는 없는 구조였습니다. **스텝에 건 `env:`는 다른 스텝에서 보이지 않습니다**.
- **검증을 job 수준 `env:`가 있는 CI(main으로 가는 PR)로 옮기고 CD의 검증 스텝은 제거했습니다**. CI와 CD가 같은 Secrets 6개로 빌드하므로, CI에서 한 번 확인하면 CD 빌드도 같은 값으로 만들어집니다.

### CI 검증 구성

`production-ci`는 PR마다 아래 순서로 실행합니다.

1. **값 확인:** 필수 값 5개가 비어 있지 않은지 확인합니다.
2. **빌드**
3. **테스트**
4. **산출물 검사:** `dist/assets/*.js` 안에 각 값이 문자열로 들어 있는지 확인합니다.

```bash
if ! grep -qF -- "$vals" dist/assets/*.js 2>/dev/null; then
  echo "❌ $key not found in build output" >&2
  exit 1
fi
```

- **값 확인만으로는 번들에 안 들어간 경우를 잡지 못합니다**. 수정 전 코드가 그 경우였습니다(값은 있는데 번들에는 없음).
- 값은 `grep -F`로 정규식 없이 그대로 찾고, 실패해도 값은 출력하지 않고 이름만 출력합니다.

## 확인 및 결과

수정 전·후 코드를 같은 더미 값 5개로 빌드하고, CI의 검사 스크립트를 그대로 실행했습니다. 값 확인(비어 있지 않은가)은 둘 다 5개 통과했고, 산출물 검사(번들 안에 있는가)는 수정 전 코드에서 **실패**했으며(번들에 있는 값은 Toss·Kakao JS 키 2개뿐이고, 카카오 리디렉트 값과 백엔드 주소 2개는 없음), 수정 후 코드에서 5개 모두 통과했습니다.

| 구분 | 내용 |
| --- | --- |
| Before | 환경 변수가 번들에 들어갔는지 확인하는 곳이 없어서, 배포한 앱이 API를 부르지 못하고 나서야 알았습니다. |
| After | CI가 값 확인 → 빌드 → 테스트 → 산출물 검사 순서로 실행해, 번들에 값이 빠지면 CI가 실패합니다. |
