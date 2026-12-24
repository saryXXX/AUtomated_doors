import { Suspense, lazy, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { useData } from "../useData";
import { STATUS_LABEL, words, type RequestStatus } from "../api";
import { BarList, ChartCard, LineChart, SegmentBar, StatTile, fmt, useInView } from "../charts/charts";
import { countryName, TN_NAMES } from "../charts/names";

const WorldMap = lazy(() => import("../charts/Maps").then((m) => ({ default: m.WorldMap })));
const TunisiaMap = lazy(() => import("../charts/Maps").then((m) => ({ default: m.TunisiaMap })));

type Totals = { views: number; visitors: number; quotes: number; carts: number; spins: number; productViews: number };
type Stats = {
  range: { from: string; to: string; days: number };
  totals: Totals;
  previous: Totals;
  daily: { day: string; views: number; visitors: number }[];
  products: { product: string; category: string; views: number; visitors: number; spins: number; carts: number; quotes: number }[];
  categories: { category: string; views: number; visitors: number; quotes: number }[];
  countries: { country: string; visitors: number; views: number }[];
  regions: { region: string; visitors: number; views: number }[];
  cities: { city: string; country: string; visitors: number }[];
  referrers: { referrer: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
  pages: { path: string; views: number; visitors: number }[];
};

type ReqTotals = { requests: number; quotes: number; contacts: number; replied: number; won: number; lost: number; spam: number; medianReplyHours: number | null };
type ReqStats = {
  totals: ReqTotals;
  previous: ReqTotals;
  daily: { day: string; quotes: number; contacts: number }[];
  statuses: { status: RequestStatus; requests: number }[];
  products: { product: string; name: string; requests: number; visitors: number }[];
  categories: { category: string; requests: number }[];
  places: { country: string; region: string | null; requests: number }[];
};

const share = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
/** Hours to a short duration: "35 min", "4.5 h", "3 days". */
const duration = (h: number | null) =>
  h === null ? "None yet" : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${fmt.format(Math.round(h * 10) / 10)} h` : `${fmt.format(Math.round(h / 24))} days`;
const placeName = (p: { country: string; region: string | null }) =>
  p.country === "TN" && p.region ? `${TN_NAMES[p.region] ?? p.region}, Tunisia` : p.country === "??" ? "Unknown" : countryName(p.country);

const PRESETS = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "12 months" },
];
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(new Date());
const minus = (d: string, n: number) => new Date(Date.parse(d) - n * 86400_000).toISOString().slice(0, 10);

const DEVICE = [
  { key: "phone", label: "Phone", color: "var(--series-1)", ink: "#fff" },
  { key: "desktop", label: "Computer", color: "var(--series-2)", ink: "#fff" },
  { key: "tablet", label: "Tablet", color: "#00b894", ink: "#fff" },
  { key: "unknown", label: "Unknown", color: "var(--ink-soft)", ink: "var(--surface)" },
];

function Lazy({ children, h }: { children: React.ReactNode; h: number }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return <div ref={ref} style={{ minHeight: seen ? undefined : h }}>{seen && <Suspense fallback={<div style={{ height: h }} />}>{children}</Suspense>}</div>;
}

export default function Overview() {
  const [days, setDays] = useState(30);
  const to = useMemo(today, []);
  const from = minus(to, days - 1);
  const q = `from=${from}&to=${to}`;
  const { data, error, loading } = useData<Stats>(`/api/stats?${q}`, { every: 5 * 60_000 });
  const { data: rq, loading: rqLoading } = useData<ReqStats>(`/api/stats/requests?${q}`, { every: 5 * 60_000 });
  const s = data;
  const product = (slug: string) => words(slug);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Visits</h1>
          <p>Counted on GAAP's own server, without cookies. Days follow Tunisian time.</p>
          <p className="kpi-note">Not counted: bots, automated browsers, and any browser signed in to this dashboard, including this one. To see your own visit, open the site in a private window.</p>
        </div>
      </div>
      <div className="filters" role="group" aria-label="Period">
        <div className="seg">
          {PRESETS.map((p) => <button key={p.days} aria-pressed={days === p.days} onClick={() => setDays(p.days)}>{p.label}</button>)}
        </div>
        <a className="btn btn-ghost btn-small" href={`/api/stats/export.csv?${q}`} download><Download aria-hidden /> Export CSV</a>
        {loading && s && <span className="small soft" role="status">Updating</span>}
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      {!s ? (!error && <p className="soft">Loading</p>) : (
        <div className="stack">
          <div>
            <div className="kpis">
              <StatTile hero label="Visitors" value={s.totals.visitors} before={s.previous.visitors} />
              <StatTile label="Page views" value={s.totals.views} before={s.previous.views} />
              <StatTile label="Product page views" value={s.totals.productViews} before={s.previous.productViews} />
              <StatTile label="Quote requests" value={s.totals.quotes} before={s.previous.quotes} />
              <StatTile label="Added to cart" value={s.totals.carts} before={s.previous.carts} />
              <StatTile label="Doors turned by hand" value={s.totals.spins} before={s.previous.spins} />
            </div>
            <p className="kpi-note">Changes compare with the {s.range.days} days before.</p>
            <ChartCard
              title="Visitors and page views per day" loading={loading}
              rows={s.daily.filter((d) => d.views || d.visitors).length ? s.daily : []}
              columns={[
                { key: "day", label: "Day", value: (r) => r.day },
                { key: "visitors", label: "Visitors", num: true, value: (r) => fmt.format(r.visitors) },
                { key: "views", label: "Page views", num: true, value: (r) => fmt.format(r.views) },
              ]}
            >
              <LineChart
                days={s.daily.map((d) => d.day)}
                series={[
                  { key: "views", label: "Page views", color: "var(--series-1)", values: s.daily.map((d) => d.views) },
                  { key: "visitors", label: "Visitors", color: "var(--series-2)", values: s.daily.map((d) => d.visitors) },
                ]}
              />
            </ChartCard>
          </div>

          {rq && <RequestStats s={rq} days={s.range.days} loading={rqLoading} />}

          <div className="grid-2">
            <ChartCard
              title="Most visited products" note="Page views of each product page" loading={loading} rows={s.products}
              columns={[
                { key: "p", label: "Product", value: (r) => product(r.product) },
                { key: "c", label: "Category", value: (r) => words(r.category) },
                { key: "v", label: "Views", num: true, value: (r) => fmt.format(r.views) },
                { key: "u", label: "Visitors", num: true, value: (r) => fmt.format(r.visitors) },
                { key: "s", label: "Turned", num: true, value: (r) => fmt.format(r.spins) },
                { key: "k", label: "Cart", num: true, value: (r) => fmt.format(r.carts) },
                { key: "q", label: "Quotes", num: true, value: (r) => fmt.format(r.quotes) },
              ]}
            >
              <BarList rows={s.products} name={(r) => product(r.product)} value={(r) => r.views}
                detail={(r) => [
                  { label: "views", value: fmt.format(r.views) }, { label: "visitors", value: fmt.format(r.visitors) },
                  { label: "turned by hand", value: fmt.format(r.spins) }, { label: "quote requests", value: fmt.format(r.quotes) },
                ]} />
            </ChartCard>
            <ChartCard
              title="Most visited categories" note="Product and category page views" loading={loading} rows={s.categories}
              columns={[
                { key: "c", label: "Category", value: (r) => words(r.category) },
                { key: "v", label: "Views", num: true, value: (r) => fmt.format(r.views) },
                { key: "u", label: "Visitors", num: true, value: (r) => fmt.format(r.visitors) },
                { key: "q", label: "Quotes", num: true, value: (r) => fmt.format(r.quotes) },
              ]}
            >
              <BarList rows={s.categories} name={(r) => words(r.category)} value={(r) => r.views}
                detail={(r) => [{ label: "views", value: fmt.format(r.views) }, { label: "visitors", value: fmt.format(r.visitors) }, { label: "quote requests", value: fmt.format(r.quotes) }]} />
            </ChartCard>
          </div>

          <div className="grid-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 22rem), 1fr))" }}>
            <ChartCard
              title="Visitors by country" note="Tunisia and abroad" loading={loading} rows={s.countries}
              columns={[
                { key: "c", label: "Country", value: (r) => countryName(r.country) },
                { key: "u", label: "Visitors", num: true, value: (r) => fmt.format(r.visitors) },
                { key: "v", label: "Page views", num: true, value: (r) => fmt.format(r.views) },
              ]}
            >
              <Lazy h={260}><WorldMap rows={s.countries} /></Lazy>
              <div style={{ marginTop: "1rem" }}>
                <BarList rows={s.countries} max={6} name={(r) => countryName(r.country)} value={(r) => r.visitors} />
              </div>
            </ChartCard>
            <ChartCard
              title="Visitors in Tunisia" note="By governorate" loading={loading} rows={s.regions}
              empty="No visitors from Tunisia with a known governorate in this period."
              columns={[
                { key: "g", label: "Governorate", value: (r) => TN_NAMES[r.region] ?? r.region },
                { key: "u", label: "Visitors", num: true, value: (r) => fmt.format(r.visitors) },
                { key: "v", label: "Page views", num: true, value: (r) => fmt.format(r.views) },
              ]}
            >
              <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 13rem), 1fr))", alignItems: "start" }}>
                <Lazy h={300}><TunisiaMap rows={s.regions} /></Lazy>
                <BarList rows={s.regions} max={8} name={(r) => TN_NAMES[r.region] ?? r.region} value={(r) => r.visitors} />
              </div>
            </ChartCard>
          </div>

          <div className="grid-2">
            <ChartCard
              title="Where visitors came from" note="The site that linked to GAAP, for visits that did not start here" loading={loading} rows={s.referrers}
              empty="No visits from other sites in this period."
              columns={[{ key: "r", label: "Site", value: (r) => r.referrer }, { key: "u", label: "Visitors", num: true, value: (r) => fmt.format(r.visitors) }]}
            >
              <BarList rows={s.referrers} name={(r) => r.referrer} value={(r) => r.visitors} />
            </ChartCard>
            <ChartCard
              title="Devices" note="By screen width" loading={loading} rows={s.devices}
              columns={[{ key: "d", label: "Device", value: (r) => DEVICE.find((d) => d.key === r.device)?.label ?? r.device }, { key: "u", label: "Visitors", num: true, value: (r) => fmt.format(r.visitors) }]}
            >
              <SegmentBar parts={DEVICE.map((d) => ({ ...d, value: s.devices.find((x) => x.device === d.key)?.visitors ?? 0 })).filter((d) => d.value > 0)} />
              <h3 style={{ marginTop: "1.5rem", marginBottom: "0.75rem" }}>Cities</h3>
              <BarList rows={s.cities} max={6} name={(r) => `${r.city}, ${countryName(r.country)}`} value={(r) => r.visitors} />
            </ChartCard>
          </div>

          <ChartCard
            title="Most viewed pages" loading={loading} rows={s.pages}
            columns={[{ key: "p", label: "Page", value: (r) => r.path }, { key: "v", label: "Views", num: true, value: (r) => fmt.format(r.views) }, { key: "u", label: "Visitors", num: true, value: (r) => fmt.format(r.visitors) }]}
          >
            <BarList rows={s.pages} name={(r) => r.path} value={(r) => r.views} />
          </ChartCard>
          <p className="small soft">Locations come from the visitor's network address, using IP to City Lite by DB-IP (CC BY 4.0, db-ip.com). They are approximate. Governorate boundaries: geoBoundaries (CC BY 4.0).</p>
        </div>
      )}
    </>
  );
}

function RequestStats({ s, days, loading }: { s: ReqStats; days: number; loading: boolean }) {
  const t = s.totals;
  const p = s.previous;
  return (
    <section className="stack" aria-labelledby="rq-title" style={{ gap: "1rem" }}>
      <div>
        <h2 id="rq-title" style={{ fontSize: "1.25rem" }}>Quote requests and messages</h2>
        <p className="small soft" style={{ marginTop: "0.25rem" }}>Sent from the site's forms. Spam is left out of every figure except its own count.</p>
      </div>
      <div>
        <div className="kpis">
          <StatTile hero label="Requests" value={t.requests} before={p.requests} />
          <StatTile label="Quote requests" value={t.quotes} before={p.quotes} />
          <StatTile label="Messages" value={t.contacts} before={p.contacts} />
          <StatTile label="Answered" value={share(t.replied, t.requests)} text={`${share(t.replied, t.requests)}%`} />
          <StatTile label="Median first answer" value={t.medianReplyHours ?? 0} text={duration(t.medianReplyHours)}
            before={t.medianReplyHours === null || p.medianReplyHours === null ? undefined : p.medianReplyHours} upIsGood={false} />
          <StatTile label="Won" value={t.won} before={p.won} />
        </div>
        <p className="kpi-note">
          Changes compare with the {days} days before. {fmt.format(t.lost)} lost, {fmt.format(t.spam)} caught as spam.
        </p>
        <ChartCard
          title="Requests per day" loading={loading} empty="No requests in this period yet."
          rows={s.daily.some((d) => d.quotes || d.contacts) ? s.daily : []}
          columns={[
            { key: "day", label: "Day", value: (r) => r.day },
            { key: "q", label: "Quote requests", num: true, value: (r) => fmt.format(r.quotes) },
            { key: "c", label: "Messages", num: true, value: (r) => fmt.format(r.contacts) },
          ]}
        >
          <LineChart
            days={s.daily.map((d) => d.day)}
            series={[
              { key: "quotes", label: "Quote requests", color: "var(--series-1)", values: s.daily.map((d) => d.quotes) },
              { key: "contacts", label: "Messages", color: "var(--series-2)", values: s.daily.map((d) => d.contacts) },
            ]}
          />
        </ChartCard>
      </div>
      <div className="grid-2">
        <ChartCard
          title="Products asked about" note="Quote requests naming each product, beside the people who opened its page" loading={loading}
          rows={s.products} empty="No quote requests named a product in this period."
          columns={[
            { key: "p", label: "Product", value: (r) => r.name },
            { key: "r", label: "Requests", num: true, value: (r) => fmt.format(r.requests) },
            { key: "v", label: "Page visitors", num: true, value: (r) => fmt.format(r.visitors) },
            { key: "x", label: "Requests per 100 visitors", num: true, value: (r) => (r.visitors ? fmt.format(Math.round((r.requests / r.visitors) * 100)) : "") },
          ]}
        >
          <BarList rows={s.products} name={(r) => r.name} value={(r) => r.requests}
            detail={(r) => [
              { label: "quote requests", value: fmt.format(r.requests) },
              { label: "people opened the page", value: fmt.format(r.visitors) },
              ...(r.visitors ? [{ label: "requests per 100 visitors", value: fmt.format(Math.round((r.requests / r.visitors) * 100)) }] : []),
            ]} />
        </ChartCard>
        <ChartCard
          title="Categories asked about" note="The category chosen in the quote form" loading={loading}
          rows={s.categories} empty="No quote requests in this period."
          columns={[{ key: "c", label: "Category", value: (r) => words(r.category) }, { key: "r", label: "Requests", num: true, value: (r) => fmt.format(r.requests) }]}
        >
          <BarList rows={s.categories} name={(r) => words(r.category)} value={(r) => r.requests} />
        </ChartCard>
      </div>
      <div className="grid-2">
        <ChartCard
          title="Where requests come from" note="Approximate, from the network address" loading={loading}
          rows={s.places} empty="No requests in this period."
          columns={[{ key: "p", label: "Place", value: placeName }, { key: "r", label: "Requests", num: true, value: (r) => fmt.format(r.requests) }]}
        >
          <BarList rows={s.places} max={8} name={placeName} value={(r) => r.requests} />
        </ChartCard>
        <ChartCard
          title="Where they stand now" note="Requests from this period, by their status today" loading={loading}
          rows={[...s.statuses].sort((a, b) => b.requests - a.requests)} empty="No requests in this period."
          columns={[{ key: "s", label: "Status", value: (r) => STATUS_LABEL[r.status] }, { key: "r", label: "Requests", num: true, value: (r) => fmt.format(r.requests) }]}
        >
          <BarList rows={[...s.statuses].sort((a, b) => b.requests - a.requests)} name={(r) => STATUS_LABEL[r.status]} value={(r) => r.requests} />
        </ChartCard>
      </div>
    </section>
  );
}
