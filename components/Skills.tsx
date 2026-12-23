"use client";
import { useState, type MouseEvent } from "react";
import { experience, projects, skills } from "@/lib/data";

/** The same tool goes by slightly different names in the skills list and project tags. */
const alias: Record<string, string[]> = {
  CNNs: ["CNN"],
  LLMs: ["FLAN-T5", "Qwen2.5", "Qwen3-1.7B", "Ollama"],
  SBERT: ["Sentence-BERT"],
  ChromaDB: ["Chroma"],
  "AI Agents": ["Multi-Agent"],
  "Multi-Agent Orchestration": ["Multi-Agent"],
  "Multimodal Retrieval": ["CLIP"],
  "Text Classification": ["Classification"],
};

function findUses(tool: string) {
  const names = [tool, ...(alias[tool] ?? [])].map((n) => n.toLowerCase());
  const mentions = names.map(
    (n) => new RegExp(`(^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i"),
  );
  return {
    projects: projects.filter((p) => p.tags.some((tag) => names.includes(tag.toLowerCase()))),
    companies: experience
      .filter((job) => !job.role.includes("Teaching"))
      .filter((job) => {
        const text = [...job.details, ...(job.work ?? []).flatMap((w) => w.points)].join(" ");
        return mentions.some((mention) => mention.test(text));
      })
      .map((job) => job.company),
  };
}
const uses = new Map(skills.flatMap((group) => group.items).map((tool) => [tool, findUses(tool)]));

/** Opens a project's notes in place, without scrolling away from the tools. */
function openProject(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  history.replaceState(history.state, "", event.currentTarget.hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export default function Skills() {
  const [selected, setSelected] = useState("PyTorch");
  return (
    <section id="skills" className="section panel" aria-labelledby="skills-title">
      <h2 id="skills-title" className="sec-title">
        Tools
      </h2>
      <p className="sec-note">Select a bright one to see where I used it.</p>
      <div className="tools">
        {skills.map((group) => (
          <section key={group.t} aria-label={group.t}>
            <h3>{group.t}</h3>
            <div>
              <ul>
                {group.items.map((tool) => {
                  const found = uses.get(tool)!;
                  const used = found.projects.length + found.companies.length > 0;
                  return (
                    <li key={tool}>
                      {used ? (
                        <button
                          type="button"
                          aria-expanded={selected === tool}
                          onClick={() => setSelected(selected === tool ? "" : tool)}
                        >
                          {tool}
                        </button>
                      ) : (
                        <span>{tool}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {group.items.includes(selected) && (
                <p className="tool-uses">
                  Used in{" "}
                  {uses.get(selected)!.companies.map((company) => (
                    <a key={company} href="#experience">
                      {company}
                    </a>
                  ))}
                  {uses.get(selected)!.projects.map((project) => (
                    <a key={project.num} href={`#project-${project.num}`} onClick={openProject}>
                      {project.name}
                    </a>
                  ))}
                </p>
              )}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
