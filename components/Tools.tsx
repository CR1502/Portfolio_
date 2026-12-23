"use client";
import { useState } from "react";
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

export default function Tools() {
  const [selected, setSelected] = useState("PyTorch");
  return (
    <section id="tools" className="read" aria-labelledby="tools-title">
      <h2 id="tools-title">Tools</h2>
      <p className="soft">Choose an underlined one to see where I used it.</p>
      {skills.map((group) => (
        <section className="tools" key={group.t} aria-label={group.t}>
          <h3>{group.t}</h3>
          <div>
            <ul>
              {group.items.map((tool) => {
                const found = uses.get(tool)!;
                return (
                  <li key={tool}>
                    {found.projects.length + found.companies.length ? (
                      <button type="button" aria-expanded={selected === tool} onClick={() => setSelected(selected === tool ? "" : tool)}>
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
              <p className="uses">
                <span>Used in</span>
                {uses.get(selected)!.companies.map((company) => (
                  <a key={company} href="#experience">
                    {company}
                  </a>
                ))}
                {uses.get(selected)!.projects.map((project) => (
                  <a key={project.num} href={`#project-${project.num}`} aria-haspopup="dialog">
                    {project.name}
                  </a>
                ))}
              </p>
            )}
          </div>
        </section>
      ))}
    </section>
  );
}
