import { Link } from "react-router-dom";

import { ChevronRightIcon } from "../components/Icons";
import { hasPage, PORTFOLIO } from "../content/portfolio";
import { INTERNSHIPS, PROJECTS } from "../content/site";
import { usePageTitle } from "../hooks/usePageTitle";

function DocRow({ to, children }: { to: string; children: string }) {
  return (
    <li>
      <Link className="doc-row" to={to}>
        <span>{children}</span>
        <ChevronRightIcon />
      </Link>
    </li>
  );
}

/** 포트폴리오 전체 목록. 프로젝트별로 개요와 문제 해결 글을 한 곳에 모아 보여 준다. */
export default function PortfolioIndex() {
  usePageTitle("포트폴리오");
  const resume = [...INTERNSHIPS, ...PROJECTS];

  return (
    <div className="page">
      <h1 className="page-title">포트폴리오</h1>

      {PORTFOLIO.map((project) => {
        const hasOverview = hasPage(project.overview);
        const pages = project.pages.filter((page) => hasPage(page.path));
        if (!hasOverview && pages.length === 0) return null;
        const info = resume.find((item) => item.id === project.id);

        return (
          <section className="index-project" key={project.id} aria-labelledby={`index-${project.id}`}>
            <header className="entry-head">
              <h2 className="entry-title" id={`index-${project.id}`}>
                {project.name}
              </h2>
              {info && <p className="entry-period">{info.period}</p>}
            </header>
            {info && <p className="entry-summary">{info.summary}</p>}

            {hasOverview && (
              <ul className="doc-list">
                <DocRow to={project.overview}>서비스 개요</DocRow>
              </ul>
            )}
            {pages.length > 0 && (
              <>
                <p className="doc-group">문제 해결</p>
                <ul className="doc-list">
                  {pages.map((page) => (
                    <DocRow key={page.path} to={page.path}>
                      {page.title}
                    </DocRow>
                  ))}
                </ul>
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
