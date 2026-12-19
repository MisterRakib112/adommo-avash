import Container from "./Container";

// A landing-page section: optional centred header, then content in the page container.
// scroll-mt keeps anchor targets clear of the fixed navbar.
export default function Section({ id, eyebrow, title, lead, children, className = "" }) {
  return (
    <section id={id} className={`scroll-mt-20 py-20 sm:py-28 ${className}`}>
      <Container>
        {(eyebrow || title || lead) && (
          <header className="mx-auto mb-12 max-w-2xl text-center">
            {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent">{eyebrow}</p>}
            {title && <h2 className="mt-3 text-title font-extrabold text-balance">{title}</h2>}
            {lead && <p className="mt-4 text-lg leading-relaxed text-pretty text-muted">{lead}</p>}
          </header>
        )}
        {children}
      </Container>
    </section>
  );
}
