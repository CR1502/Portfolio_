export default function Hero() {
  return (
    <section id="home" className="stage hero" data-shape="brain" data-side="right" aria-labelledby="hero-title">
      <div className="pin">
        <h1 id="hero-title">Craig Lionel Roberts</h1>
        <p className="lead">
          I build the systems around the model: retrieval, agents, evaluation, and infrastructure.
        </p>
        <div className="actions">
          <a className="button main" href="#work">
            See the projects
          </a>
          <a className="button" href="/Craig_Roberts.pdf" target="_blank" rel="noreferrer">
            Read my résumé
          </a>
        </div>
      </div>
    </section>
  );
}
