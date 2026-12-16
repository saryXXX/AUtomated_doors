import { PageHeader } from "../components/layout/Layout";
import { company } from "../data/company";
import { useTitle } from "../hooks/useTitle";

export default function Legal() {
  useTitle("Legal notice");
  return (
    <>
      <PageHeader title="Legal notice" intro={`Company registration, terms of sale and the privacy policy of ${company.name} will be published here.`} />
      <div className="wrap grid gap-6 pb-[var(--section)]">
        <section id="privacy" className="measure grid scroll-mt-28 gap-3">
          <h2 className="text-display-md">Privacy</h2>
          <p className="text-ink-soft">This site stores your cart, wishlist, comparison and form submissions in your own browser (local storage) so they are kept between visits. Nothing is sent to a server yet. Clearing your browser data removes them.</p>
        </section>
      </div>
    </>
  );
}
