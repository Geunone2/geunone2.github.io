import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

import { hasPage, PORTFOLIO } from "../content/portfolio";
import { PROFILE } from "../content/site";
import { ChevronRightIcon } from "./Icons";
import ThemeToggle from "./ThemeToggle";

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "nav-item is-active" : "nav-item";

function Toggle({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" className="nav-toggle" aria-expanded={open} aria-label={label} onClick={onClick}>
      <ChevronRightIcon />
    </button>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, "");
  const onPortfolio = path === "/portfolio" || path.startsWith("/portfolio/");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  // 인쇄할 때 PDF 파일 이름이 "박근원_이력서"가 되도록 제목을 잠시 바꾼다.
  useEffect(() => {
    let original = document.title;
    const before = () => {
      original = document.title;
      document.title = `${PROFILE.name}_이력서`;
    };
    const after = () => {
      document.title = original;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);

  // md 파일이 실제로 있는 페이지만 트리에 올린다.
  const projects = PORTFOLIO.map((project) => ({
    ...project,
    hasOverview: hasPage(project.overview),
    pages: project.pages.filter((page) => hasPage(page.path)),
  })).filter((project) => project.hasOverview || project.pages.length > 0);

  // 지금 보고 있는 프로젝트. 이동할 때 포트폴리오와 이 프로젝트만 펼친다(나머지는 직접 열 수 있다).
  const currentId = projects.find(
    (project) => project.overview === path || project.pages.some((page) => page.path === path),
  )?.id;
  const [portfolioOpen, setPortfolioOpen] = useState(onPortfolio);
  const [openProjects, setOpenProjects] = useState<string[]>(currentId ? [currentId] : []);

  useEffect(() => {
    setPortfolioOpen(onPortfolio);
    setOpenProjects(currentId ? [currentId] : []);
  }, [onPortfolio, currentId]);

  const toggleProject = (id: string) =>
    setOpenProjects((open) => (open.includes(id) ? open.filter((x) => x !== id) : [...open, id]));

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        본문으로 건너뛰기
      </a>

      <aside className={menuOpen ? "sidebar is-open" : "sidebar"}>
        <div className="sidebar-top">
          <Link to="/" className="brand">
            <strong>{PROFILE.name}</strong>
            <span>{PROFILE.role}</span>
          </Link>
          <button
            type="button"
            className="menu-button"
            aria-expanded={menuOpen}
            aria-controls="site-panel"
            onClick={() => setMenuOpen((open) => !open)}
          >
            메뉴
          </button>
        </div>

        <div className="sidebar-panel" id="site-panel">
          <nav className="side-nav" aria-label="사이트">
            <ul className="nav-list">
              <li>
                <NavLink to="/" end className={navClass}>
                  이력서
                </NavLink>
              </li>
              <li>
                <div className="nav-row">
                  <NavLink
                    to="/portfolio"
                    end
                    className={({ isActive }) =>
                      isActive ? "nav-item is-active" : onPortfolio ? "nav-item is-parent" : "nav-item"
                    }
                  >
                    포트폴리오
                  </NavLink>
                  {projects.length > 0 && (
                    <Toggle
                      open={portfolioOpen}
                      label="포트폴리오 목록"
                      onClick={() => setPortfolioOpen((open) => !open)}
                    />
                  )}
                </div>

                {portfolioOpen && projects.length > 0 && (
                  <ul className="nav-tree">
                    {projects.map((project) => {
                      const current = project.id === currentId;
                      const open = openProjects.includes(project.id);
                      const hasChildren = project.hasOverview || project.pages.length > 0;
                      return (
                        <li key={project.id}>
                          {hasChildren ? (
                            <button
                              type="button"
                              className={current ? "nav-item nav-fold is-parent" : "nav-item nav-fold"}
                              aria-expanded={open}
                              onClick={() => toggleProject(project.id)}
                            >
                              {project.name}
                              <ChevronRightIcon />
                            </button>
                          ) : (
                            <p className={current ? "nav-item is-parent" : "nav-item"}>{project.name}</p>
                          )}

                          {open && hasChildren && (
                            <div className="nav-sub">
                              {project.hasOverview && (
                                <ul className="nav-list">
                                  <li>
                                    <NavLink to={project.overview} end className={navClass}>
                                      서비스 개요
                                    </NavLink>
                                  </li>
                                </ul>
                              )}
                              {project.pages.length > 0 && (
                                <>
                                  <p className="nav-label">문제 해결</p>
                                  <ul className="nav-list">
                                    {project.pages.map((page) => (
                                      <li key={page.path}>
                                        <NavLink to={page.path} end className={navClass}>
                                          {page.title}
                                        </NavLink>
                                      </li>
                                    ))}
                                  </ul>
                                </>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            </ul>
          </nav>
          <div className="sidebar-foot">
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <main id="main" className="main" tabIndex={-1}>
        <Suspense
          fallback={
            <p className="loading" role="status">
              불러오는 중
            </p>
          }
        >
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
