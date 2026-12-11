import { useEffect } from "react";

import { PROFILE } from "../content/site";

const DEFAULT_TITLE = `${PROFILE.name} | ${PROFILE.role}`;

/** 탭 제목을 "글 제목 | 박근원"으로 맞춘다. 제목이 없으면 기본 제목으로 되돌린다. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${PROFILE.name}` : DEFAULT_TITLE;
  }, [title]);
}
