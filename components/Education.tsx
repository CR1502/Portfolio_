import { education } from "@/lib/data";

export default function Education() {
  return (
    <section id="education" className="read" aria-labelledby="education-title">
      <h2 id="education-title">Education</h2>
      <div className="degrees">
        {education.map((item) => {
          const [score, scale] = item.gpa.split("/");
          return (
            <article key={item.deg}>
              <h3>{item.deg.replace(" — ", ", ")}</h3>
              <p>{item.school.replace(" — ", ", ")}</p>
              <p className="soft">{item.meta.join(", ")}</p>
              <p className="figure">
                {score} <small>GPA out of {scale}</small>
              </p>
              <p className="soft">{item.courses}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
