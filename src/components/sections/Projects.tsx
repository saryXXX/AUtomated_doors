import { projects } from "../../data/projects";
import { industryById } from "../../data/industries";
import { useT } from "../../i18n";

/**
 * Featured installations. Renders nothing until real projects exist in
 * src/data/projects.ts: no sample case studies.
 */
export function Projects() {
  const { t } = useT("home");
  if (projects.length === 0) return null;
  return (
    <section className="section" aria-labelledby="projects-title">
      <div className="wrap">
        <h2 id="projects-title" className="text-display-xl">
          {t("projects.title")}
        </h2>
        <ul className="mt-12 grid gap-8 md:grid-cols-12">
          {projects.map((p, i) => (
            <li key={p.slug} className={i % 3 === 0 ? "md:col-span-7" : "md:col-span-5"}>
              <figure className="grid gap-4">
                <img src={p.photo.src} alt={p.photo.alt} loading="lazy" width={1200} height={800} className="aspect-[3/2] w-full rounded-sm object-cover" />
                <figcaption className="grid gap-1">
                  <span className="font-display text-xl font-semibold">{p.name}</span>
                  <span className="text-sm text-ink-soft">
                    {p.installation} · {industryById[p.industry].name}
                  </span>
                  <span className="measure text-ink-soft">{p.description}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
