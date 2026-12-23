"use client";
import { useEffect, useRef, useState } from "react";
import { holdShape } from "./Particles";
import { projects, type Project } from "@/lib/data";

const find = (hash: string) => projects.find((p) => `#project-${p.num}` === hash) ?? null;

/** Everything about one project, in a panel beside its shape. Any link to #project-<num> opens
 *  it, so every project has an address of its own. */
export default function Notes() {
  const dialog = useRef<HTMLDialogElement>(null), opener = useRef<HTMLElement | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [side, setSide] = useState<"left" | "right">("left");

  useEffect(() => {
    const open = (next: Project, from: HTMLElement | null) => {
      const shapeSide = document.getElementById(next.num)?.dataset.side === "left" ? "left" : "right";
      opener.current = from;
      holdShape({ name: next.num, side: shapeSide });
      setSide(shapeSide === "left" ? "right" : "left");
      setProject(next);
      history.replaceState(history.state, "", `#project-${next.num}`);
    };
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#project-"]');
      const next = link && find(link.hash);
      if (!next) return;
      event.preventDefault();
      open(next, link);
    };
    const follow = () => {
      const next = find(location.hash);
      if (next) open(next, null);
      else dialog.current?.close();
    };
    if (find(location.hash)) follow();
    document.addEventListener("click", click);
    window.addEventListener("hashchange", follow);
    return () => {
      document.removeEventListener("click", click);
      window.removeEventListener("hashchange", follow);
      holdShape(null);
    };
  }, []);

  useEffect(() => {
    if (project && !dialog.current!.open) dialog.current!.showModal();
    dialog.current!.scrollTop = 0;
  }, [project]);

  return (
    <dialog
      ref={dialog}
      className="notes"
      data-side={side}
      aria-labelledby="notes-title"
      onClose={() => {
        holdShape(null);
        setProject(null);
        if (find(location.hash)) history.replaceState(history.state, "", location.pathname + location.search);
        opener.current?.focus({ preventScroll: true });
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      {project && (
        <div className="notes-body">
          <div className="notes-head">
            <h2 id="notes-title">{project.name}</h2>
            <button type="button" className="button" onClick={() => dialog.current?.close()} autoFocus>
              Close
            </button>
          </div>
          <p className="notes-sub">{project.sub}</p>
          <p className="soft">{project.date}</p>
          <div className="actions">
            {project.demo && (
              <a className="button main" href={project.demo} target="_blank" rel="noreferrer">
                {project.demoLabel ?? "Open the live demo"}
              </a>
            )}
            {project.gh && (
              <a className={project.demo ? "button" : "button main"} href={project.gh} target="_blank" rel="noreferrer">
                Read the code
              </a>
            )}
            {project.model && (
              <a className="button" href={project.model} target="_blank" rel="noreferrer">
                Model on Hugging Face
              </a>
            )}
          </div>
          {project.metrics && (
            <dl className="figures">
              {project.metrics.map((m) => (
                <div key={m.label}>
                  <dt>{m.label}</dt>
                  <dd>{m.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p>{project.desc}</p>
          {project.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img {...project.image} alt={project.image.alt} loading="lazy" />
          )}
          {project.note && <p className="soft">{project.note}</p>}
          <p className="soft">Built with {project.tags.join(", ")}.</p>
        </div>
      )}
    </dialog>
  );
}
