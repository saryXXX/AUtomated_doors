import { asset } from "../lib/asset";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { company } from "../data/company";
import { useTitle } from "../hooks/useTitle";

const services = [
  { title: "Sale", body: "Automatic door systems, operators, sensors and access control, specified for the opening and the building." },
  { title: "Installation", body: "Survey, fitting and commissioning, so the entrance works on the day it opens." },
  { title: "Maintenance", body: "Planned servicing and repair to keep every door moving safely for years." },
];

export default function About() {
  useTitle("About us");
  return (
    <>
      <PageHeader title="About us" intro={company.description} />
      <div className="wrap pb-12 md:pb-16">
        <img src={asset("media/film/entrance-d-end.webp")} alt="Oak and limestone lobby behind an automatic entrance, illustrative render" width={1920} height={1080} className="aspect-[16/9] w-full rounded-sm object-cover md:aspect-[21/9]" />
      </div>
      <div className="wrap pb-[var(--section)]">
        <ul className="grid gap-10 border-t border-line pt-10 md:grid-cols-3">
          {services.map((s) => (
            <li key={s.title} className="grid content-start gap-3">
              <div className="rule-brass" />
              <h2 className="text-display-md">{s.title}</h2>
              <p className="text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-16 flex flex-wrap gap-3">
          <Link to="/contact" className="btn btn-primary">Contact our experts</Link>
          <Link to="/products" className="btn btn-ghost">Discover our products</Link>
        </div>
      </div>
    </>
  );
}
