"use client";
import { reducedMotion } from "@/lib/motion";
/** Sticky scroll layout adapted from Componentry Sticky Scroll Cards.
 * Card material adapted from Componentry Orbit Card Stack.
 * MIT © 2026 Harsh Jadhav. License: /vendor/componentry-LICENSE.txt */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import ProjectVisual from "./ProjectVisual";
import { projects, type Project } from "@/lib/data";
/** The newest projects play as the sticky sequence; the rest sit in the index below. */
const featured = projects.slice(0, 4);
const archive = projects.slice(4);
function OpenButton({ project, onOpen }: {
  project: Project;
  onOpen: (project: Project, button: HTMLButtonElement) => void;
}) {
  return (
    <button
      className="project-open orbit-card-open"
      aria-labelledby={`project-${project.num}`}
      aria-haspopup="dialog"
      onClick={(event) => onOpen(project, event.currentTarget)}
    >
      <span className="sr-only">Open project notes</span>
    </button>
  );
}
export default function Projects() {
  const dialog = useRef<HTMLDialogElement>(null),
    opener = useRef<HTMLElement | null>(null),
    stage = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<Project | null>(null);
  const [front, setFront] = useState(0);
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    const preference = reducedMotion();
    let frame = 0;
    let reduced = preference.matches;
    const update = () => {
      frame = 0;
      const steps = Array.from(host.querySelectorAll<HTMLElement>(".sticky-project-step"));
      // The stylesheet decides when cards pin; follow it rather than repeat its conditions.
      const flat = reduced || getComputedStyle(steps[0]).position !== "sticky";
      const progress = Math.max(0, Math.min(1, -host.getBoundingClientRect().top / Math.max(1, host.offsetHeight - innerHeight)));
      let foremost = 0;
      steps.forEach((step, index) => {
        if (step.getBoundingClientRect().top <= innerHeight * 0.18) foremost = index;
        const start = index / (featured.length + 1);
        const local = Math.max(0, Math.min(1, (progress - start) / (1 - start)));
        const resting = Math.max(0.56, 1 - (featured.length - index - 1) * 0.095);
        step.style.setProperty("--stack-scale", String(flat ? 1 : 1 - (1 - resting) * local));
      });
      steps.forEach((step, index) => { step.inert = !flat && index < foremost; });
      setFront(foremost);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    const motion = (event: MediaQueryListEvent) => { reduced = event.matches; queue(); };
    const observer = new ResizeObserver(queue);
    observer.observe(host);
    observer.observe(document.documentElement);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    preference.addEventListener("change", motion);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      preference.removeEventListener("change", motion);
    };
  }, []);
  useEffect(() => {
    if (!selected || !dialog.current) return;
    const modal = dialog.current,
      overflow = document.body.style.overflow;
    modal.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      if (modal.open) modal.close();
      opener.current?.focus({ preventScroll: true });
    };
  }, [selected]);
  const open = (project: Project, button: HTMLElement | null) => {
    opener.current = button;
    setSelected(project);
    history.replaceState(history.state, "", `#project-${project.num}`);
  };
  // Every project has its own link: /#project-groundwork opens straight to its notes.
  useEffect(() => {
    const follow = () => {
      const project = projects.find((p) => `#project-${p.num}` === location.hash);
      if (project) open(project, document.activeElement as HTMLElement | null);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  const closed = () => {
    setSelected(null);
    history.replaceState(history.state, "", location.pathname + location.search);
  };
  return (
    <>
      <section
        id="projects"
        className="orbit-projects sticky-projects"
        aria-labelledby="projects-title"
      >
        <div className="projects-head">
          <h2 id="projects-title" className="sec-title">
            Selected projects
          </h2>
        </div>
        <div ref={stage} className="sticky-project-stack" role="list" aria-label="Latest projects">
          {featured.map((p, i) => {
            const style = {
              "--stack-tilt": `${[-1.25, 0.85, -0.65, 1.35, -0.9][i % 5]}deg`,
              "--stack-order": i,
              zIndex: i + 1,
            } as CSSProperties;
            return (
              <div className="sticky-project-step" key={p.num} style={style} role="listitem">
                <article
                  className={`orbit-card sticky-project-card${front === i ? " is-active" : ""}`}
                  aria-current={front === i ? "true" : undefined}
                >
                  <div className="orbit-art">
                    <ProjectVisual project={p.num} />
                  </div>
                  <div className="orbit-copy">
                    <p className="orbit-date">{p.date}</p>
                    <h3 id={`project-${p.num}`}>{p.name}</h3>
                    <p className="orbit-sub">{p.sub}</p>
                    {p.metrics && (
                      <dl className="card-figures">
                        {p.metrics.map((m) => (
                          <div key={m.label}>
                            <dt>{m.label}</dt>
                            <dd>{m.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    <p className="card-links">
                      <span>Project notes</span>
                      {p.demo && (
                        <a href={p.demo} target="_blank" rel="noreferrer">
                          Live demo<span className="sr-only"> of {p.name}</span>
                        </a>
                      )}
                      {p.gh && (
                        <a href={p.gh} target="_blank" rel="noreferrer">
                          Code<span className="sr-only"> for {p.name}</span>
                        </a>
                      )}
                    </p>
                  </div>
                  <OpenButton project={p} onOpen={open} />
                </article>
              </div>
            );
          })}
        </div>
        <div className="section panel index">
          <h3 className="index-title">More projects</h3>
          <ul>
            {archive.map((p) => (
              <li key={p.num}>
                <div className="index-art">
                  <ProjectVisual project={p.num} />
                </div>
                <div className="index-copy">
                  <h4 id={`project-${p.num}`}>{p.name}</h4>
                  <p>{p.sub}</p>
                  <p className="index-result">{p.result}</p>
                  <p className="role-when">
                    {p.date}
                    {p.demo && ", live demo"}
                  </p>
                </div>
                <OpenButton project={p} onOpen={open} />
              </li>
            ))}
          </ul>
        </div>
      </section>
      <dialog
        ref={dialog}
        className="project-dialog"
        data-featured={selected && featured.includes(selected) ? "true" : undefined}
        aria-labelledby="dialog-project-title"
        aria-describedby="dialog-project-description"
        onClose={(event) => {
          if (!event.currentTarget.open) closed();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter(
            (element) =>
              element.tabIndex >= 0 &&
              element.getBoundingClientRect().width > 0 &&
              getComputedStyle(element).visibility !== "hidden",
          );
          const first = controls[0],
            last = controls[controls.length - 1];
          if (!first) {
            event.preventDefault();
            return;
          }
          if (
            event.shiftKey &&
            (document.activeElement === first ||
              !event.currentTarget.contains(document.activeElement))
          ) {
            event.preventDefault();
            last.focus();
          } else if (
            !event.shiftKey &&
            (document.activeElement === last ||
              !event.currentTarget.contains(document.activeElement))
          ) {
            event.preventDefault();
            first.focus();
          }
        }}
        onClick={(event) => {
          const r = event.currentTarget.getBoundingClientRect();
          if (
            event.target === event.currentTarget &&
            (event.clientX < r.left ||
              event.clientX > r.right ||
              event.clientY < r.top ||
              event.clientY > r.bottom)
          )
            event.currentTarget.close();
        }}
      >
        {selected && (
          <>
            <div className="dialog-top">
              <p className="eyebrow">{selected.date}</p>
              <button
                className="dialog-close neu"
                aria-label="Close project"
                onClick={() => dialog.current?.close()}
                autoFocus
              >
                ✕
              </button>
            </div>
            <h2 id="dialog-project-title">{selected.name}</h2>
            <p className="dialog-subtitle">{selected.sub}</p>
            <p id="dialog-project-description" className="dialog-description">
              {selected.desc}
            </p>
            {selected.metrics && (
              <div className="metrics">
                {selected.metrics.map((m) => (
                  <div key={m.label}>
                    <strong>{m.value}</strong>
                    <span>{m.label}</span>
                  </div>
                ))}
              </div>
            )}
            {selected.note && <p className="benchmark-note">{selected.note}</p>}
            <div className="project-tags">
              {selected.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <div className="dialog-links">
              {selected.gh ? (
                <a
                  className="button primary"
                  href={selected.gh}
                  target="_blank"
                  rel="noreferrer"
                >
                  Explore the code ↗
                </a>
              ) : (
                <p className="repo-note">Public repository not listed</p>
              )}
              {selected.demo && (
                <a
                  className="button neu"
                  href={selected.demo}
                  target="_blank"
                  rel="noreferrer"
                >
                  Live demo ↗
                </a>
              )}
              {selected.model && (
                <a
                  className="button neu"
                  href={selected.model}
                  target="_blank"
                  rel="noreferrer"
                >
                  Model on Hugging Face ↗
                </a>
              )}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
