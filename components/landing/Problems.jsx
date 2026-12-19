import { Container } from "@/components/ui";
import Icon from "./Icon";
import { problems, roles } from "./content";
import { RevealGroup, RevealItem, SectionHeader } from "./Reveal";

// Cards are not links, so they lift on hover (mouse only) but have no press state.
const card = "lift h-full rounded-3xl border border-line bg-surface/60 p-6 shadow-card sm:p-7";

export function Problems() {
  return (
    <section id="problems" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeader
          eyebrow="Why Adommo Avash"
          title="Problems we solve"
          lead="These three problems were observed in the daily work of the coaching center."
        />
        <RevealGroup as="ul" className="grid gap-5 lg:grid-cols-3">
          {problems.map((p) => (
            <RevealItem as="li" key={p.title}>
              <div className={card}>
                <span className="grid size-12 place-items-center rounded-2xl bg-accent/12 text-accent">
                  <Icon name={p.icon} />
                </span>
                <h3 className="mt-5 text-lg font-bold">{p.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{p.text}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}

export function Roles() {
  return (
    <section id="roles" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeader eyebrow="Roles" title="Built for three roles" />
        <RevealGroup as="ul" className="grid gap-5 lg:grid-cols-3">
          {roles.map((r) => (
            <RevealItem as="li" key={r.name}>
              <div className={`${card} relative overflow-hidden`} style={{ "--role": r.color }}>
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-(--role)" />
                <span className="grid size-12 place-items-center rounded-2xl bg-(--role)/15 text-(--role)">
                  <Icon name={r.icon} />
                </span>
                <h3 className="mt-5 text-xl font-bold">{r.name}</h3>
                <p className="mt-2 leading-relaxed text-muted">{r.text}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
