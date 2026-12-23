const links = [
  { href: "#work", label: "Work", small: true },
  { href: "#experience", label: "Experience", small: true },
  { href: "#education", label: "Education" },
  { href: "#tools", label: "Tools" },
  { href: "#contact", label: "Contact", small: true },
];

export default function Header() {
  return (
    <header className="top">
      <a className="mark" href="#home">
        Craig Roberts
      </a>
      <nav aria-label="Main">
        {links.map((link) => (
          <a key={link.href} href={link.href} className={link.small ? undefined : "wide-only"}>
            {link.label}
          </a>
        ))}
        <a className="wide-only" href="/Craig_Roberts.pdf" target="_blank" rel="noreferrer">
          Résumé
        </a>
      </nav>
    </header>
  );
}
