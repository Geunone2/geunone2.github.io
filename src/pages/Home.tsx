import { Link } from "react-router-dom";

import { ChevronRightIcon, ExternalIcon, GitHubIcon, MailIcon } from "../components/Icons";
import Emphasis from "../components/Emphasis";
import ProjectEntry from "../components/ProjectEntry";
import {
  AWARDS,
  EDUCATION,
  INTERNSHIPS,
  PAPERS,
  PROFILE,
  PROJECTS,
  SECTIONS,
} from "../content/site";
import { usePageTitle } from "../hooks/usePageTitle";

function PortfolioLink() {
  return (
    <Link className="section-link" to="/portfolio">
      포트폴리오 보기
      <ChevronRightIcon />
    </Link>
  );
}

export default function Home() {
  usePageTitle();
  return (
    <div className="page">
      <header className="hero">
        <h1>{PROFILE.headline}</h1>
        <p className="hero-role">{PROFILE.role}</p>
        <ul className="contact">
          <li>
            <a
              className="contact-link"
              href={PROFILE.github.href}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`GitHub ${PROFILE.github.label}`}
              title={PROFILE.github.label}
            >
              <span className="icon-box">
                <GitHubIcon />
              </span>
              <span className="contact-text print-only">{PROFILE.github.label}</span>
            </a>
          </li>
          <li>
            <a className="contact-link" href={`mailto:${PROFILE.email}`} aria-label={`이메일 ${PROFILE.email}`}>
              <span className="icon-box">
                <MailIcon />
              </span>
              <span className="contact-text">{PROFILE.email}</span>
            </a>
          </li>
        </ul>
      </header>

      <section className="section" aria-labelledby="intro">
        <h2 className="section-title" id="intro">
          {SECTIONS.intro}
        </h2>
        <div className="intro">
          {PROFILE.intro.map((sentence) => (
            <p key={sentence}>
              <Emphasis text={sentence} />
            </p>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="internship">
        <div className="section-head">
          <h2 className="section-title" id="internship">
            {SECTIONS.internship}
          </h2>
          <PortfolioLink />
        </div>
        {INTERNSHIPS.map((project) => (
          <ProjectEntry key={project.id} project={project} />
        ))}
      </section>

      <section className="section" aria-labelledby="projects">
        <div className="section-head">
          <h2 className="section-title" id="projects">
            {SECTIONS.projects}
          </h2>
          <PortfolioLink />
        </div>
        {PROJECTS.map((project) => (
          <ProjectEntry key={project.id} project={project} />
        ))}
      </section>

      <section className="section" aria-labelledby="papers">
        <h2 className="section-title" id="papers">
          {SECTIONS.papers}
        </h2>
        <ul className="rows">
          {PAPERS.map((paper) => (
            <li key={paper.href}>
              <a className="ext-link" href={paper.href} target="_blank" rel="noreferrer noopener">
                {paper.title}
                <ExternalIcon />
              </a>
              <span className="row-date">{paper.date}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="awards">
        <h2 className="section-title" id="awards">
          {SECTIONS.awards}
        </h2>
        <ul className="rows">
          {AWARDS.map((award) => (
            <li key={award.title}>
              <span>{award.title}</span>
              <span className="row-date">{award.date}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="education">
        <h2 className="section-title" id="education">
          {SECTIONS.education}
        </h2>
        <ul className="rows">
          {EDUCATION.map((item) => (
            <li key={item.title}>
              <span>
                {item.title} <span className="row-note">({item.note})</span>
              </span>
              <span className="row-date">{item.date}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
