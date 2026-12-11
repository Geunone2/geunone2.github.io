// 홈(이력서) 데이터.
// - 소개·담당·불릿은 이력서 문장을 쓴다.
// - 문장부호: "~니다"로 끝나는 문장은 마침표를 찍고, 명사로 끝나는 불릿(구축, 생성 등)은 찍지 않는다.
//   마침표 없이 이어지는 문장은 "\n"으로 줄을 나눈다(화면에서 줄바꿈으로 보인다).
// - **굵게**로 감싼 부분은 화면에서 강조된다(글자는 바꾸지 않고 표시만 한다).
// - 근거 링크는 아직 달지 않는다. 필요해지면 Claim에 evidence를 추가한다.
import type { PagePath } from "./portfolio";

export type Claim = {
  text: string;
  /** 상세 페이지가 있으면 "자세히 보기"로 이어진다. */
  pagePath?: PagePath;
};

export type Project = {
  id: "cavac" | "reboot" | "nextframe";
  name: string;
  summary: string;
  team: string;
  period: string;
  role: string;
  stack: readonly string[];
  claims: readonly Claim[];
  overview: PagePath;
};

/** 홈의 섹션. 사이드바 이동 메뉴와 본문 제목이 같은 목록을 쓴다. 키가 곧 앵커 id다. */
export const SECTIONS = {
  intro: "소개",
  internship: "인턴",
  projects: "프로젝트",
  papers: "논문",
  awards: "수상이력",
  education: "학력 & 교육",
} as const;

export const PROFILE = {
  name: "박근원",
  role: "Frontend Developer",
  headline: "견고한 기반을 만드는 개발자 박근원입니다.",
  email: "rmsdnjsaos@gmail.com",
  github: { label: "github.com/geunone2", href: "https://github.com/geunone2" },
  intro: [
    "사용자에게 안정적인 서비스를 제공하고, **팀이 일관된 기준으로 서비스를 개선할 수 있는 개발 환경**을 만드는 것을 중요하게 생각합니다.",
    "기술적 문제가 발생하면 추측에 의존하기보다 **원인을 분석하고, 측정과 검증을 통해 해결 방안의 타당성을 확인**합니다.",
    "기능 구현 이후에도 예외 상황과 변경 가능성을 고려하며, **테스트를 통해 코드의 신뢰성을 확보**하고자 합니다.",
    "**코드 리뷰와 개발 환경 표준화**를 통해 팀원들이 일관된 기준으로 개발하고 결과물을 개선할 수 있도록 노력합니다.",
    "AI를 활용해 개발 효율을 높이되, 기술적 의사결정과 결과물의 검증은 직접 수행하며 **충분히 이해한 코드만 반영**합니다.",
  ],
} as const;

export const INTERNSHIPS: readonly Project[] = [
  {
    id: "cavac",
    name: "CAVAC",
    summary: "중앙백신연구소 전시 부스용 게임 키오스크 앱",
    team: "FE 4명, BE 1명",
    period: "2026.09 ~ 2026.11",
    role: "광역이음 산업 인프라 연계 Pre-인턴십에서 중앙백신연구소와 직접 소통하며 전시 부스 운영을 위한 백신·카드 관리자 설정 도메인과 공통 UI를 개발했고, 기업을 방문해 키오스크 동작을 직접 확인했습니다.",
    stack: [
      "React",
      "TypeScript",
      "Electron",
      "Vite",
      "TailwindCSS",
      "Zustand",
      "zod",
      "Bun Test",
      "Biome",
      "GitHub Actions",
      "Figma",
    ],
    overview: "/portfolio/cavac",
    claims: [
      {
        text: "애플리케이션 실행 지연을 단계별로 측정하여 반복적인 압축 해제 과정이 **전체 지연의 약 97%를 차지함을 확인**\n빌드 설정 변경 효과를 검증 후, Portable 템플릿을 수정해 압축 해제 리소스를 재사용하도록 개선하고 압축 해제 대상 용량을 422MB → 324MB로 축소, 실제 테스트한 Windows PC 1대 환경에서 **재실행 시간 약 81% 단축(2.64초 → 0.5초)**",
        pagePath: "/portfolio/cavac/portable-startup",
      },
      {
        text: "백신 항원 수정, 카드 제품 12칸(쌍 수 변경·등록·삭제 시 당겨 올리기) 규칙을 독립적으로 검증할 수 있도록 **순수 함수로 분리하고 테스트와 함께 작성** (**규칙 테스트 153개**, 백신·카드 편집 규칙 파일 5개, 함수 커버리지 100%)",
        pagePath: "/portfolio/cavac/antigen-edit-rules",
      },
      {
        text: "관리자 화면별로 중복 구현된 이미지 선택 로직을 **공통 훅으로 통합**하여 축종·제품·백신 화면에서 재사용하도록 구성하고, 표시용 컴포넌트 16개를 생성",
        pagePath: "/portfolio/cavac",
      },
      {
        text: "팀원 PR 84건 중 62건의 코드 리뷰에 참여, **관리자 영역 테스트 186개 작성** 및 배포 후 **화면 테스트 116개 추가**를 통해 검증 범위 확대\n현장 방문 QA 17건 중 담당 영역(관리자 화면) 3건 처리(항원 고정, 미리보기 가로·세로 전환, 앱 종료)",
        pagePath: "/portfolio/cavac",
      },
      {
        text: "Figma 라이브러리를 코드 폴더 구조(Common/Vaccine/Card/Admin)와 같은 4개 섹션으로 재구성, **색상 변수 87 → 68개로 정리**하고 폴더별 접두어로 통일\n클라이언트와 지속적으로 디자인 요구사항을 조율하며 **총 22건의 피드백을 반영**",
        pagePath: "/portfolio/cavac",
      },
    ],
  },
];

export const PROJECTS: readonly Project[] = [
  {
    id: "reboot",
    name: "RE:BOOT",
    summary: "관심사에 맞는 모임 및 게시판을 제공하는 커뮤니티형 모임 플랫폼",
    team: "FE 6명",
    period: "2026.03 ~ 2026.05",
    role: "모임 상세 페이지 도메인 전체, 프로젝트 초기 스캐폴딩, 에러 모니터링 인프라를 담당했습니다.",
    stack: [
      "Next",
      "React",
      "TypeScript",
      "TanStack Query",
      "Zustand",
      "TailwindCSS",
      "Sentry",
      "Jest",
      "MSW",
      "storybook",
      "react-hook-form",
      "zod",
    ],
    overview: "/portfolio/reboot",
    claims: [
      {
        text: "팀원 간 코드 작성 기준과 협업 방식의 일관성을 확보하기 위해 **ESLint·Prettier·Husky 및 이슈·PR 템플릿을 구성**, **Storybook 기반 컴포넌트 개발 환경 구축**",
        pagePath: "/portfolio/reboot",
      },
      {
        text: "모임 상세 페이지의 초기 렌더에 필요한 **4개 API를 서버에서 Prefetch**하고, HydrationBoundary를 통해 서버의 데이터 상태를 클라이언트에 전달\n섹션별 ErrorBoundary 및 Suspense를 적용하여 참가자·리뷰·관련 모임 API **장애가 페이지 전체로 전파되지 않도록 설계**",
        pagePath: "/portfolio/reboot/section-isolation",
      },
      {
        text: "사용자 제보에 의존하는 장애 대응 방식에서 벗어나기 위해 **Sentry 기반 에러 모니터링 환경 구축**\n공통 API 요청 계층에서 5xx 오류를 수집하고, **HMAC 서명 검증을 적용한 Webhook을 구현**하여 서버 장애 발생 정보를 Discord 팀 채널에 실시간 공유",
        pagePath: "/portfolio/reboot/sentry-discord",
      },
      {
        text: "참가자 목록에 **무한 스크롤을 적용**하고 중복 데이터 표시를 방지하기 위한 검증 로직 구현\n커서 기반 API에서 페이지 번호 UI를 지원하기 위한 **리뷰 섹션용 페이지네이션 훅 개발**",
        pagePath: "/portfolio/reboot/participants-cursor",
      },
    ],
  },
  {
    id: "nextframe",
    name: "NextFrame",
    summary: "좌석 예매 및 결제 서비스",
    team: "FE 2명, BE 2명",
    period: "2025.05 ~ 2025.12",
    role: "API 연동 계층 전반·좌석 예매 도메인·결제(Toss)·테스트 인프라(Jest 초기 설정 + MSW 개발용 API 모킹)·CI/CD 파이프라인 구축을 담당했습니다.",
    stack: [
      "React",
      "TypeScript",
      "Vite",
      "TanStack Query",
      "Zustand",
      "TailwindCSS",
      "Jest",
      "MSW",
      "React Router",
      "GitHub Actions",
      "Toss Payments",
    ],
    overview: "/portfolio/nextframe",
    claims: [
      {
        text: "**좌석 병합·구역별 금액 계산·최대 4석 선택 훅 개발** 및 대기 화면·스케줄 ID 로드 오류 등 QA 이슈 해결",
        pagePath: "/portfolio/nextframe",
      },
      {
        text: "파일마다 흩어진 fetch 호출을 제네릭 + 인증 옵션 + **상태코드→에러 타입 매핑 구조로 통합**",
        pagePath: "/portfolio/nextframe/api-client",
      },
      {
        text: "GitHub Actions 3개 워크플로우 구축, 환경 변수 번들 미반영으로 배포 후 런타임에 백엔드 API 호출을 실패하던 문제를 빌드된 dist/assets/*.js에 각 VITE_* 값 포함 여부 검사로 **CI에서 사전 차단**",
        pagePath: "/portfolio/nextframe/env-bundle-check",
      },
      {
        text: "리뷰 API 실패 시, 공연 상세 페이지 전체가 에러 화면으로 바뀌던 문제 → 쿼리를 라우트 ErrorBoundary에 위임하지 않고, **섹션 내부에서 분기 렌더(loading/error/empty)하도록 격리**",
        pagePath: "/portfolio/nextframe/review-isolation",
      },
    ],
  },
];

export const PAPERS = [
  {
    title: "온라인 정신상담 플랫폼을 통한 현대인의 심리적 고통 완화와 상담 인식 개선 방안",
    date: "2024.12",
    href: "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12042268",
  },
  {
    title: "학생 중심으로 UI를 개선한 기숙사 웹 서비스",
    date: "2024.01",
    href: "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE11714753",
  },
] as const;

export const AWARDS = [
  { title: "국립 한밭대학교 제13회 정보기술대학 경진대회 동상", date: "2024.12" },
  { title: "KCC2024 학부생/주니어논문 경진대회 학부생부문 장려상", date: "2024.06" },
] as const;

export const EDUCATION = [
  { title: "코드잇 프론트엔드 단기 심화", date: "2026.02 ~ 2026.04", note: "수료" },
  { title: "국립 한밭대학교 정보통신공학과", date: "2019.03 ~ 2025.02", note: "졸업" },
] as const;
