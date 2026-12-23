export default function About() {
  return (
    <section
      id="about"
      className="section panel about"
      aria-labelledby="about-title"
    >
      <h2 id="about-title" className="sr-only">
        About
      </h2>
      <p className="about-lead">
        I’m Craig, an AI engineer based in Boston with an MS in Artificial
        Intelligence from Northeastern University.
      </p>
      <div className="about-body">
        <p>
          At Staples, I worked on multi-agent document extraction, retrieval
          assistants, and the validation and evaluation layers around them. At
          Northeastern, I’ve helped graduate students turn AI and NLP concepts
          into working implementations.
        </p>
        <p>
          My projects follow that same thread: understand the problem, measure
          the behavior, and build something that can be inspected and
          reproduced.
        </p>
      </div>
    </section>
  );
}
