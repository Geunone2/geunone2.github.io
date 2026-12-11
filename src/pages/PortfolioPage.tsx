import { useEffect, useState } from "react";
import Markdown, { type Components } from "react-markdown";
import { Link, useLocation } from "react-router-dom";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

import { ArrowLeftIcon, ExternalIcon, GitHubIcon } from "../components/Icons";
import { hasPage, loadPage, PORTFOLIO, resolveImage } from "../content/portfolio";
import { usePageTitle } from "../hooks/usePageTitle";
import NotFound from "./NotFound";
import "../article.css";

function plainText(node: React.ReactNode): string | null {
  if (typeof node === "string") return node;
  if (Array.isArray(node) && node.every((n) => typeof n === "string")) return node.join("");
  return null;
}

function markdownComponents(pagePath: string): Components {
  return {
    a({ href = "", children }) {
      if (href.startsWith("/")) return <Link to={href}>{children}</Link>;
      if (href.startsWith("#")) return <a href={href}>{children}</a>;
      const github = /^https:\/\/github\.com\//.test(href);
      const label = href.replace(/^https:\/\//, "");
      // 주소 글자가 그대로 링크 이름인 GitHub 링크는 아이콘으로만 보여 준다.
      if (github && plainText(children) === href) {
        return (
          <a
            className="icon-link"
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`GitHub ${label}`}
            title={label}
          >
            <span className="icon-box">
              <GitHubIcon />
            </span>
          </a>
        );
      }
      return (
        <a className="ext-link" href={href} target="_blank" rel="noreferrer noopener">
          {github && <GitHubIcon />}
          {children}
          {!github && <ExternalIcon />}
        </a>
      );
    },
    img({ src, alt }) {
      const url = typeof src === "string" ? resolveImage(pagePath, src) : undefined;
      if (!url) {
        if (import.meta.env.DEV) console.warn(`[portfolio] 이미지를 찾지 못했습니다: ${String(src)}`);
        return null;
      }
      return <img src={url} alt={alt ?? ""} loading="lazy" decoding="async" />;
    },
    table({ children }) {
      return (
        <div className="table-wrap">
          <table>{children}</table>
        </div>
      );
    },
  };
}

type Loaded = { md: string } | { failed: true } | null;

function Article({ path }: { path: string }) {
  const [loaded, setLoaded] = useState<Loaded>(null);

  useEffect(() => {
    let cancelled = false;
    loadPage(path).then(
      (md) => {
        if (!cancelled) setLoaded({ md });
      },
      () => {
        if (!cancelled) setLoaded({ failed: true });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [path]);

  const md = loaded && "md" in loaded ? loaded.md : undefined;
  usePageTitle(md?.match(/^#\s+(.+)$/m)?.[1]);

  const project = PORTFOLIO.find(
    (p) => p.overview === path || p.pages.some((page) => page.path === path),
  );
  const isOverview = project?.overview === path;
  const toProject = !isOverview && project !== undefined && hasPage(project.overview);
  const backTo = toProject ? project.overview : "/portfolio";
  const backLabel = toProject ? `${project.name} 프로젝트로 돌아가기` : "포트폴리오로 돌아가기";

  return (
    <div className="page article">
      {project && (
        <>
          <p className="back">
            <Link to={backTo}>
              <ArrowLeftIcon />
              {backLabel}
            </Link>
          </p>
          {!isOverview && <p className="crumb">문제 해결</p>}
        </>
      )}
      {md !== undefined && (
        <Markdown
          remarkPlugins={[[remarkGfm, { singleTilde: false }]]}
          rehypePlugins={[[rehypeHighlight, { detect: false }]]}
          components={markdownComponents(path)}
        >
          {md}
        </Markdown>
      )}
      {loaded && "failed" in loaded && (
        <p className="load-error" role="alert">
          글을 불러오지 못했습니다. 새로고침해 주세요.
        </p>
      )}
    </div>
  );
}

export default function PortfolioPage() {
  const path = useLocation().pathname.replace(/\/+$/, "");
  return hasPage(path) ? <Article key={path} path={path} /> : <NotFound />;
}
