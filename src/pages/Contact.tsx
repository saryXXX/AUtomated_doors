import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { QuoteForm } from "../components/forms/QuoteForm";
import { company } from "../data/company";
import { useTitle } from "../hooks/useTitle";

export default function Contact() {
  useTitle("Contact");
  const details = [
    company.email && ["Email", <a key="e" href={`mailto:${company.email}`} className="underline">{company.email}</a>],
    company.phone && ["Phone", <a key="p" href={`tel:${company.phone.replace(/\s/g, "")}`} className="underline">{company.phone}</a>],
    company.address && ["Address", company.address],
    company.hours && ["Hours", company.hours],
  ].filter(Boolean) as [string, React.ReactNode][];

  return (
    <>
      <PageHeader title="Contact our experts" intro="Questions about a door, a site or a service visit. For a priced proposal, use the quotation form." />
      <div className="wrap grid gap-12 pb-[var(--section)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <QuoteForm variant="contact" />
        <aside className="grid content-start gap-6 lg:border-l lg:border-line lg:pl-10">
          {details.length > 0 && (
            <dl className="grid gap-4">
              {details.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm text-ink-soft">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="grid gap-3">
            <h2 className="font-display text-xl">Planning a project?</h2>
            <p className="text-ink-soft">Describe the opening and the building, and we will prepare a quotation.</p>
            <Link to="/quote" className="btn btn-primary justify-self-start">Request a quote</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
