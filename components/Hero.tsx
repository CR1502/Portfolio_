import PointCloudBrain from "./PointCloudBrain";

export default function Hero() {
  return (
    <section className="opening" id="home" aria-labelledby="hero-title">
      <div className="opening-copy">
        <h1 id="hero-title">Intelligence, engineered for the real world.</h1>
        <p className="opening-lead">
          I build the systems around the model: retrieval, agents, evaluation,
          and infrastructure, connected with care and built to ship.
        </p>
        <div className="opening-actions">
          <a className="button primary" href="#projects">
            See the projects
          </a>
          <a
            className="button quiet"
            href="/Craig_Roberts.pdf"
            target="_blank"
            rel="noreferrer"
          >
            Read my résumé
          </a>
        </div>
        <p className="opening-facts">
          MS in AI, Northeastern University, 2026. Based in Boston.
        </p>
      </div>
      <PointCloudBrain />
    </section>
  );
}
