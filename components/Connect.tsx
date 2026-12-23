import ContactForm from "./ContactForm";

const links = [
  { label: "LinkedIn", detail: "Message me", href: "https://linkedin.com/in/croberts02" },
  { label: "GitHub", detail: "Read the code", href: "https://github.com/CR1502" },
  { label: "Résumé", detail: "One page, PDF", href: "/Craig_Roberts.pdf" },
];

export default function Connect() {
  // Without an endpoint the form cannot send, so the direct links take its place.
  const formReady = Boolean(process.env.CONTACT_FORM_ENDPOINT);
  return (
    <section
      id="connect"
      className="section panel connect"
      aria-labelledby="connect-title"
    >
      <div>
        <h2 id="connect-title" className="sec-title">
          Say hello
        </h2>
        <p className="connect-lead">
          For AI engineering roles, project questions, or a conversation about
          building something together.
        </p>
      </div>
      <ul className="connect-links">
        {links.map((link) => (
          <li key={link.label}>
            <a href={link.href} target="_blank" rel="noreferrer">
              <strong>{link.label}</strong>
              <span>{link.detail}</span>
            </a>
          </li>
        ))}
      </ul>
      {formReady && <ContactForm enabled />}
    </section>
  );
}
