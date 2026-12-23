import ContactForm from "./ContactForm";

const links = [
  { label: "LinkedIn", detail: "Message me", href: "https://linkedin.com/in/croberts02" },
  { label: "GitHub", detail: "Read the code", href: "https://github.com/CR1502" },
  { label: "Résumé", detail: "One page, PDF", href: "/Craig_Roberts.pdf" },
];

export default function Contact() {
  // Without an endpoint the form cannot send, so the direct links take its place.
  const formReady = Boolean(process.env.CONTACT_FORM_ENDPOINT);
  return (
    <section id="contact" className="contact" data-shape="brain" data-side="right" aria-labelledby="contact-title">
      <h2 id="contact-title">Say hello</h2>
      <p className="lead">
        For AI engineering roles, project questions, or a conversation about building something together.
      </p>
      <ul className="ways">
        {links.map((link) => (
          <li key={link.label}>
            <a href={link.href} target="_blank" rel="noreferrer">
              <strong>{link.label}</strong>
              <span>{link.detail}</span>
            </a>
          </li>
        ))}
      </ul>
      {formReady && <ContactForm />}
    </section>
  );
}
