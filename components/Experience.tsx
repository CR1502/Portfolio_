import { experience } from "@/lib/data";

const isTeaching = (role: string) => role.includes("Teaching");
const engineering = experience.filter((item) => !isTeaching(item.role));
const teaching = experience.filter((item) => isTeaching(item.role));

export default function Experience() {
  return (
    <section
      id="experience"
      className="section panel"
      aria-labelledby="experience-title"
    >
      <h2 id="experience-title" className="sec-title">
        Experience
      </h2>
      {engineering.map((item) => (
        <article className="role" key={item.company}>
          <header className="role-head">
            <h3>{item.company}</h3>
            <p>{item.role}</p>
            <p className="role-when">
              {item.date}, {item.loc}
            </p>
          </header>
          {item.work ? (
            <div className="role-work">
              {item.work.map((system) => (
                <section key={system.title}>
                  <h4>{system.title}</h4>
                  <p className="role-figure">
                    <strong>{system.figure}</strong> {system.label}
                  </p>
                  <ul>
                    {system.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <ul className="role-points">
              {item.details.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
        </article>
      ))}
      <article className="role">
        <header className="role-head">
          <h3>Northeastern University</h3>
          <p>Graduate Teaching Assistant</p>
          <p className="role-when">Three terms, Boston, MA</p>
        </header>
        <div className="role-terms">
          {teaching.map((item) => {
            const [code, course] = item.role.split(" — ")[1].split(": ");
            return (
              <section key={item.date}>
                <h4>{course}</h4>
                <p className="role-when">
                  {code}, {item.date}
                </p>
                <ul>
                  {item.details.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </article>
    </section>
  );
}
