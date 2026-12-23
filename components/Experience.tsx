import { experience } from "@/lib/data";

const isTeaching = (role: string) => role.includes("Teaching");
const engineering = experience.filter((item) => !isTeaching(item.role));
const teaching = experience.filter((item) => isTeaching(item.role));

const Points = ({ of }: { of: string[] }) => (
  <ul className="points">
    {of.map((point) => (
      <li key={point}>{point}</li>
    ))}
  </ul>
);

export default function Experience() {
  return (
    <section id="experience" className="read" aria-labelledby="experience-title">
      <h2 id="experience-title">Experience</h2>
      <p>
        I’m an AI engineer based in Boston, with an MS in Artificial Intelligence from Northeastern University.
      </p>
      {engineering.map((item) => (
        <article className="job" key={item.company}>
          <header>
            <h3>{item.company}</h3>
            <p>{item.role}</p>
            <p className="soft">
              {item.date}, {item.loc}
            </p>
          </header>
          {item.work?.map((system) => (
            <section className="system" key={system.title}>
              <p className="figure">{system.figure}</p>
              <div>
                <h4>{system.title}</h4>
                <p className="soft">{system.label}</p>
                <Points of={system.points} />
              </div>
            </section>
          )) ?? <Points of={item.details} />}
        </article>
      ))}
      <article className="job">
        <header>
          <h3>Northeastern University</h3>
          <p>Graduate Teaching Assistant</p>
          <p className="soft">Three terms, Boston, MA</p>
        </header>
        <div className="terms">
          {teaching.map((item) => {
            const [code, course] = item.role.split(" — ")[1].split(": ");
            return (
              <section key={item.date}>
                <h4>{course}</h4>
                <p className="soft">
                  {code}, {item.date}
                </p>
                <Points of={item.details} />
              </section>
            );
          })}
        </div>
      </article>
    </section>
  );
}
