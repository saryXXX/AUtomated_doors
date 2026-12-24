import { PageHeader } from "../components/layout/Layout";
import { company } from "../data/company";
import { useTitle } from "../hooks/useTitle";
import { ONLINE } from "../lib/requests";

export default function Legal() {
  useTitle("Legal notice");
  return (
    <>
      <PageHeader title="Legal notice" intro={`Company registration, terms of sale and the privacy policy of ${company.name} will be published here.`} />
      <div className="wrap grid gap-6 pb-[var(--section)]">
        <section id="privacy" className="measure grid scroll-mt-28 gap-3">
          <h2 className="text-display-md">Privacy</h2>
          {ONLINE ? (
            <>
              <p className="text-ink-soft">
                When you send a quote request or a message, {company.name} receives your name, your contact details and what you wrote, with the page you sent it from and the approximate place (country, region and city) worked out from your network address. Only the {company.name} staff who handle requests can see it, and it is used to answer you.
              </p>
              <p className="text-ink-soft">
                To count visits, each page you open sends its address and your screen width to {company.name}'s own server, without cookies. The server keeps the country, region and city, not your network address, with a code that changes every day, so a visit cannot be linked to the next day's.
              </p>
              <p className="text-ink-soft">Your cart, wishlist and comparison stay in your own browser (local storage). Clearing your browser data removes them.</p>
              <p className="text-ink-soft">To have a request you sent corrected or erased, call {company.phone}.</p>
            </>
          ) : (
            <p className="text-ink-soft">This copy of the site stores your cart, wishlist, comparison and form submissions in your own browser (local storage) so they are kept between visits. Nothing is sent to a server. Clearing your browser data removes them.</p>
          )}
        </section>
      </div>
    </>
  );
}
