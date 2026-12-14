import { Link } from "react-router-dom";

import { hasPage, pageTitle } from "../content/portfolio";
import type { Project } from "../content/site";
import Emphasis from "./Emphasis";
import { ChevronRightIcon } from "./Icons";

export default function ProjectEntry({ project }: { project: Project }) {
  return (
    <article className="entry">
      <header className="entry-head">
        <h3 className="entry-title">
          {hasPage(project.overview) ? (
            <Link className="entry-title-link" to={project.overview}>
              {project.name}
              <ChevronRightIcon />
            </Link>
          ) : (
            project.name
          )}
        </h3>
        <p className="entry-period">{project.period}</p>
      </header>
      <p className="entry-summary">{project.summary}</p>
      <p className="entry-team">{project.team}</p>

      <p className="entry-role">{project.role}</p>

      <p className="entry-stack">
        <span className="entry-stack-key">기술 스택</span> {project.stack.join(", ")}
      </p>

      <ul className="claims">
        {project.claims.map((claim) => {
          const more = claim.pagePath && hasPage(claim.pagePath) ? claim.pagePath : undefined;
          return (
            <li className={more ? "claim has-more" : "claim"} key={claim.text}>
              <p className="claim-text">
                <Emphasis text={claim.text} />
              </p>
              {more && (
                <Link className="claim-more" to={more} aria-label={`자세히 보기: ${pageTitle(more)}`}>
                  자세히 보기
                  <ChevronRightIcon />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
