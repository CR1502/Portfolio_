import { education } from "@/lib/data";

export default function Education() {
  return (
    <section
      id="education"
      className="section panel"
      aria-labelledby="education-title"
    >
      <h2 id="education-title" className="sec-title">
        Education
      </h2>
      <div className="degrees">
        {education.map((item) => (
          <article key={item.deg}>
            <h3>{item.deg}</h3>
            <p>{item.school}</p>
            <p className="role-when">{item.meta.join(", ")}</p>
            <p className="degree-gpa">
              <strong>{item.gpa.split("/")[0]}</strong> GPA out of{" "}
              {item.gpa.split("/")[1]}
            </p>
            <p className="degree-courses">{item.courses}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
