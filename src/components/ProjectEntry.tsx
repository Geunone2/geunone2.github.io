import { Link } from "react-router-dom";

import { hasPage } from "../content/portfolio";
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
        {project.claims.map((claim) => (
          <li className="claim" key={claim.text}>
            <p className="claim-text">
              <Emphasis text={claim.text} />
              {claim.pagePath && hasPage(claim.pagePath) && (
                <>
                  <span className="claim-gap">{"  "}</span>
                  <Link className="claim-more" to={claim.pagePath}>
                    자세히 보기
                    <ChevronRightIcon />
                  </Link>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </article>
  );
}
