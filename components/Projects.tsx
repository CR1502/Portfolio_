import MoreProjects from "./MoreProjects";
import { projects } from "@/lib/data";

const featured = projects.filter((p) => p.line);
const more = projects.filter((p) => !p.line).map(({ num, name, result }) => ({ num, name, result }));

/** Each project has a screen of its own, and the particles cross the page to meet it. */
export default function Projects() {
  return (
    <div id="work">
      {featured.map((p, i) => {
        const side = i % 2 ? "left" : "right";
        return (
          <section key={p.num} id={p.num} className="stage" data-shape={p.num} data-side={side} aria-labelledby={`${p.num}-title`}>
            <div className="pin">
              <div className="copy">
                <h2 id={`${p.num}-title`}>{p.name}</h2>
                <p>{p.line}</p>
                <p className="soft">{p.fact}</p>
                <div className="actions">
                  {p.demo && (
                    <a className="button main" href={p.demo} target="_blank" rel="noreferrer">
                      {p.demoLabel}
                    </a>
                  )}
                  <a className={p.demo ? "button" : "button main"} href={`#project-${p.num}`} aria-haspopup="dialog">
                    Project notes<span className="sr-only"> for {p.name}</span>
                  </a>
                  {p.gh && (
                    <a className="button" href={p.gh} target="_blank" rel="noreferrer">
                      Code<span className="sr-only"> for {p.name}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      })}
      <MoreProjects items={more} />
    </div>
  );
}
