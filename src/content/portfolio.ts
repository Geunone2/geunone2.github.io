// 포트폴리오 상세 페이지 목록. 글 본문은 src/content/portfolio/<프로젝트>/*.md 에 둔다.
// 개요는 <프로젝트>/index.md, 문제 해결 글은 <슬러그>.md.
// md 파일이 실제로 있는 페이지만 홈의 "자세히 보기"와 사이드바에 나타난다.

export const PORTFOLIO = [
  {
    id: "cavac",
    name: "CAVAC",
    overview: "/portfolio/cavac",
    pages: [
      { path: "/portfolio/cavac/portable-startup", title: "Portable exe 시작 지연" },
      { path: "/portfolio/cavac/antigen-edit-rules", title: "항원 편집·저장 규칙 교착" },
    ],
  },
  {
    id: "reboot",
    name: "RE:BOOT",
    overview: "/portfolio/reboot",
    pages: [
      {
        path: "/portfolio/reboot/section-isolation",
        title: "서버 prefetch + 섹션별 로딩·에러 경계",
      },
      { path: "/portfolio/reboot/sentry-discord", title: "Sentry → Discord 알림 (payload 한계)" },
      { path: "/portfolio/reboot/participants-cursor", title: "참가자 무한 스크롤과 커서 전달" },
    ],
  },
  {
    id: "nextframe",
    name: "NextFrame",
    overview: "/portfolio/nextframe",
    pages: [
      { path: "/portfolio/nextframe/env-bundle-check", title: "환경 변수 번들 검증(CI)" },
      { path: "/portfolio/nextframe/review-isolation", title: "리뷰 섹션 장애 격리" },
      { path: "/portfolio/nextframe/api-client", title: "공통 API 클라이언트" },
    ],
  },
] as const;

type Project = (typeof PORTFOLIO)[number];
export type PagePath = Project["overview"] | Project["pages"][number]["path"];

// "./portfolio/cavac/index.md" → "/portfolio/cavac"
function toPath(globKey: string): string {
  return globKey.replace(/^\./, "").replace(/\.md$/, "").replace(/\/index$/, "");
}

// 글 본문은 지연 로딩한다. 페이지에 들어갈 때만 해당 md를 받는다(첫 번들에 싣지 않는다).
const sources = import.meta.glob<string>("./portfolio/**/*.md", {
  query: "?raw",
  import: "default",
});
const loaders = new Map(Object.entries(sources).map(([key, load]) => [toPath(key), load]));

/** 페이지 제목. 개요는 프로젝트 이름, 문제 해결 글은 portfolio 목록의 제목이다. */
export function pageTitle(path: string): string | undefined {
  for (const project of PORTFOLIO) {
    if (project.overview === path) return project.name;
    const pages: readonly { path: string; title: string }[] = project.pages;
    const page = pages.find((item) => item.path === path);
    if (page) return page.title;
  }
  return undefined;
}

export function hasPage(path: string): boolean {
  return loaders.has(path);
}

export function loadPage(path: string): Promise<string> {
  const load = loaders.get(path);
  return load ? load() : Promise.reject(new Error(`페이지가 없습니다: ${path}`));
}

// 이미지는 src/content/portfolio/<프로젝트>/ 아래에 두고, md에서는 같은 프로젝트 폴더 기준 상대 경로로 쓴다.
// 예: ![설명](images/flow.png) → src/content/portfolio/<프로젝트>/images/flow.png
const images = import.meta.glob<string>("./portfolio/**/*.{png,jpg,jpeg,webp,gif,svg}", {
  query: "?url",
  import: "default",
  eager: true,
});

/** md 안의 상대 경로 이미지를 번들된 주소로 바꾼다. 외부 주소(노션 등)는 쓰지 않는다. */
export function resolveImage(pagePath: string, src: string): string | undefined {
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(src)) return undefined;
  const project = pagePath.split("/")[2];
  return images[`./portfolio/${project}/${src.replace(/^\.\//, "")}`];
}
