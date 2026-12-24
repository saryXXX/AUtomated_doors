import { Suspense, lazy, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { useData } from "../useData";
import { words, type RequestStatus } from "../api";
import { BarList, ChartCard, LineChart, SegmentBar, StatTile, fmt, percent, useInView } from "../charts/charts";
import { countryName, TN_NAMES } from "../charts/names";
import { t, useT } from "../i18n";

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
  h === null ? t("overview:duration.none")
  : h < 1 ? t("overview:duration.min", { n: Math.max(1, Math.round(h * 60)) })
  : h < 48 ? t("overview:duration.h", { n: fmt.format(Math.round(h * 10) / 10) })
  : t("overview:duration.days", { n: fmt.format(Math.round(h / 24)) });
const placeName = (p: { country: string; region: string | null }) =>
  p.country === "TN" && p.region ? `${TN_NAMES[p.region] ?? p.region}, ${countryName("TN")}` : countryName(p.country);
/** A product family id in the dashboard's language; ids outside the list keep their words. */
const category = (id: string) => {
  const name = t(`common:category.${id}`);
  return name === `category.${id}` ? words(id) : name;
};

const PRESETS = [7, 30, 90, 365];
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(new Date());
const minus = (d: string, n: number) => new Date(Date.parse(d) - n * 86400_000).toISOString().slice(0, 10);

const DEVICE = [
  { key: "phone", color: "var(--series-1)", ink: "#fff" },
  { key: "desktop", color: "var(--series-2)", ink: "#fff" },
  { key: "tablet", color: "#00b894", ink: "#fff" },
  { key: "unknown", color: "var(--ink-soft)", ink: "var(--surface)" },
];

function Lazy({ children, h }: { children: React.ReactNode; h: number }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return <div ref={ref} style={{ minHeight: seen ? undefined : h }}>{seen && <Suspense fallback={<div style={{ height: h }} />}>{children}</Suspense>}</div>;
}

export default function Overview() {
  const { t } = useT("overview");
  const [days, setDays] = useState(30);
  const to = useMemo(today, []);
  const from = minus(to, days - 1);
  const q = `from=${from}&to=${to}`;
  const { data, error, loading } = useData<Stats>(`/api/stats?${q}`, { every: 5 * 60_000 });
  const { data: rq, loading: rqLoading } = useData<ReqStats>(`/api/stats/requests?${q}`, { every: 5 * 60_000 });
  const s = data;
  const product = (slug: string) => words(slug);
  const devices = DEVICE.map((d) => ({ ...d, label: t(`devices.${d.key}`) }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("title")}</h1>
          <p>{t("intro")}</p>
          <p className="kpi-note">{t("notCounted")}</p>
        </div>
      </div>
      <div className="filters" role="group" aria-label={t("period")}>
        <div className="seg">
          {PRESETS.map((n) => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>{t(`presets.${n}`)}</button>)}
        </div>
        <a className="btn btn-ghost btn-small" href={`/api/stats/export.csv?${q}`} download><Download aria-hidden /> {t("export")}</a>
        {loading && s && <span className="small soft" role="status">{t("updating")}</span>}
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      {!s ? (!error && <p className="soft">{t("loading")}</p>) : (
        <div className="stack">
          <div>
            <div className="kpis">
              <StatTile hero label={t("kpi.visitors")} value={s.totals.visitors} before={s.previous.visitors} />
              <StatTile label={t("kpi.views")} value={s.totals.views} before={s.previous.views} />
              <StatTile label={t("kpi.productViews")} value={s.totals.productViews} before={s.previous.productViews} />
              <StatTile label={t("kpi.quotes")} value={s.totals.quotes} before={s.previous.quotes} />
              <StatTile label={t("kpi.carts")} value={s.totals.carts} before={s.previous.carts} />
              <StatTile label={t("kpi.spins")} value={s.totals.spins} before={s.previous.spins} />
            </div>
            <p className="kpi-note">{t("compare", { days: s.range.days })}</p>
            <ChartCard
              title={t("daily")} loading={loading}
              rows={s.daily.filter((d) => d.views || d.visitors).length ? s.daily : []}
              columns={[
                { key: "day", label: t("col.day"), value: (r) => r.day },
                { key: "visitors", label: t("col.visitors"), num: true, value: (r) => fmt.format(r.visitors) },
                { key: "views", label: t("col.views"), num: true, value: (r) => fmt.format(r.views) },
              ]}
            >
              <LineChart
                days={s.daily.map((d) => d.day)}
                series={[
                  { key: "views", label: t("col.views"), color: "var(--series-1)", values: s.daily.map((d) => d.views) },
                  { key: "visitors", label: t("col.visitors"), color: "var(--series-2)", values: s.daily.map((d) => d.visitors) },
                ]}
              />
            </ChartCard>
          </div>

          {rq && <RequestStats s={rq} days={s.range.days} loading={rqLoading} />}

          <div className="grid-2">
            <ChartCard
              title={t("products.title")} note={t("products.note")} loading={loading} rows={s.products}
              columns={[
                { key: "p", label: t("col.product"), value: (r) => product(r.product) },
                { key: "c", label: t("col.category"), value: (r) => category(r.category) },
                { key: "v", label: t("col.viewsShort"), num: true, value: (r) => fmt.format(r.views) },
                { key: "u", label: t("col.visitors"), num: true, value: (r) => fmt.format(r.visitors) },
                { key: "s", label: t("col.turned"), num: true, value: (r) => fmt.format(r.spins) },
                { key: "k", label: t("col.cart"), num: true, value: (r) => fmt.format(r.carts) },
                { key: "q", label: t("col.quotes"), num: true, value: (r) => fmt.format(r.quotes) },
              ]}
            >
              <BarList rows={s.products} name={(r) => product(r.product)} value={(r) => r.views}
                detail={(r) => [
                  { label: t("detail.views"), value: fmt.format(r.views) }, { label: t("detail.visitors"), value: fmt.format(r.visitors) },
                  { label: t("detail.turned"), value: fmt.format(r.spins) }, { label: t("detail.quoteRequests"), value: fmt.format(r.quotes) },
                ]} />
            </ChartCard>
            <ChartCard
              title={t("categories.title")} note={t("categories.note")} loading={loading} rows={s.categories}
              columns={[
                { key: "c", label: t("col.category"), value: (r) => category(r.category) },
                { key: "v", label: t("col.viewsShort"), num: true, value: (r) => fmt.format(r.views) },
                { key: "u", label: t("col.visitors"), num: true, value: (r) => fmt.format(r.visitors) },
                { key: "q", label: t("col.quotes"), num: true, value: (r) => fmt.format(r.quotes) },
              ]}
            >
              <BarList rows={s.categories} name={(r) => category(r.category)} value={(r) => r.views}
                detail={(r) => [{ label: t("detail.views"), value: fmt.format(r.views) }, { label: t("detail.visitors"), value: fmt.format(r.visitors) }, { label: t("detail.quoteRequests"), value: fmt.format(r.quotes) }]} />
            </ChartCard>
          </div>

          <div className="grid-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 22rem), 1fr))" }}>
            <ChartCard
              title={t("countries.title")} note={t("countries.note")} loading={loading} rows={s.countries}
              columns={[
                { key: "c", label: t("col.country"), value: (r) => countryName(r.country) },
                { key: "u", label: t("col.visitors"), num: true, value: (r) => fmt.format(r.visitors) },
                { key: "v", label: t("col.views"), num: true, value: (r) => fmt.format(r.views) },
              ]}
            >
              <Lazy h={260}><WorldMap rows={s.countries} /></Lazy>
              <div style={{ marginTop: "1rem" }}>
                <BarList rows={s.countries} max={6} name={(r) => countryName(r.country)} value={(r) => r.visitors} />
              </div>
            </ChartCard>
            <ChartCard
              title={t("tunisia.title")} note={t("tunisia.note")} loading={loading} rows={s.regions}
              empty={t("tunisia.empty")}
              columns={[
                { key: "g", label: t("col.governorate"), value: (r) => TN_NAMES[r.region] ?? r.region },
                { key: "u", label: t("col.visitors"), num: true, value: (r) => fmt.format(r.visitors) },
                { key: "v", label: t("col.views"), num: true, value: (r) => fmt.format(r.views) },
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
              title={t("referrers.title")} note={t("referrers.note")} loading={loading} rows={s.referrers}
              empty={t("referrers.empty")}
              columns={[{ key: "r", label: t("col.site"), value: (r) => r.referrer }, { key: "u", label: t("col.visitors"), num: true, value: (r) => fmt.format(r.visitors) }]}
            >
              <BarList rows={s.referrers} name={(r) => r.referrer} value={(r) => r.visitors} />
            </ChartCard>
            <ChartCard
              title={t("devices.title")} note={t("devices.note")} loading={loading} rows={s.devices}
              columns={[{ key: "d", label: t("col.device"), value: (r) => devices.find((d) => d.key === r.device)?.label ?? r.device }, { key: "u", label: t("col.visitors"), num: true, value: (r) => fmt.format(r.visitors) }]}
            >
              <SegmentBar parts={devices.map((d) => ({ ...d, value: s.devices.find((x) => x.device === d.key)?.visitors ?? 0 })).filter((d) => d.value > 0)} />
              <h3 style={{ marginTop: "1.5rem", marginBottom: "0.75rem" }}>{t("devices.cities")}</h3>
              <BarList rows={s.cities} max={6} name={(r) => `${r.city}, ${countryName(r.country)}`} value={(r) => r.visitors} />
            </ChartCard>
          </div>

          <ChartCard
            title={t("pages")} loading={loading} rows={s.pages}
            columns={[{ key: "p", label: t("col.page"), value: (r) => r.path }, { key: "v", label: t("col.viewsShort"), num: true, value: (r) => fmt.format(r.views) }, { key: "u", label: t("col.visitors"), num: true, value: (r) => fmt.format(r.visitors) }]}
          >
            <BarList rows={s.pages} name={(r) => r.path} value={(r) => r.views} />
          </ChartCard>
          <p className="small soft">{t("sources")}</p>
        </div>
      )}
    </>
  );
}

function RequestStats({ s, days, loading }: { s: ReqStats; days: number; loading: boolean }) {
  const { t } = useT("overview");
  const tot = s.totals;
  const p = s.previous;
  const status = (code: RequestStatus) => t(`requests:status.${code}`);
  return (
    <section className="stack" aria-labelledby="rq-title" style={{ gap: "1rem" }}>
      <div>
        <h2 id="rq-title" style={{ fontSize: "1.25rem" }}>{t("rq.title")}</h2>
        <p className="small soft" style={{ marginTop: "0.25rem" }}>{t("rq.intro")}</p>
      </div>
      <div>
        <div className="kpis">
          <StatTile hero label={t("rq.kpi.requests")} value={tot.requests} before={p.requests} />
          <StatTile label={t("rq.kpi.quotes")} value={tot.quotes} before={p.quotes} />
          <StatTile label={t("rq.kpi.messages")} value={tot.contacts} before={p.contacts} />
          <StatTile label={t("rq.kpi.answered")} value={share(tot.replied, tot.requests)} text={percent(share(tot.replied, tot.requests))} />
          <StatTile label={t("rq.kpi.median")} value={tot.medianReplyHours ?? 0} text={duration(tot.medianReplyHours)}
            before={tot.medianReplyHours === null || p.medianReplyHours === null ? undefined : p.medianReplyHours} upIsGood={false} />
          <StatTile label={t("rq.kpi.won")} value={tot.won} before={p.won} />
        </div>
        <p className="kpi-note">
          {t("rq.compare", { days, lost: fmt.format(tot.lost), spam: fmt.format(tot.spam) })}
        </p>
        <ChartCard
          title={t("rq.daily.title")} loading={loading} empty={t("rq.daily.empty")}
          rows={s.daily.some((d) => d.quotes || d.contacts) ? s.daily : []}
          columns={[
            { key: "day", label: t("col.day"), value: (r) => r.day },
            { key: "q", label: t("col.quoteRequests"), num: true, value: (r) => fmt.format(r.quotes) },
            { key: "c", label: t("col.messages"), num: true, value: (r) => fmt.format(r.contacts) },
          ]}
        >
          <LineChart
            days={s.daily.map((d) => d.day)}
            series={[
              { key: "quotes", label: t("col.quoteRequests"), color: "var(--series-1)", values: s.daily.map((d) => d.quotes) },
              { key: "contacts", label: t("col.messages"), color: "var(--series-2)", values: s.daily.map((d) => d.contacts) },
            ]}
          />
        </ChartCard>
      </div>
      <div className="grid-2">
        <ChartCard
          title={t("rq.products.title")} note={t("rq.products.note")} loading={loading}
          rows={s.products} empty={t("rq.products.empty")}
          columns={[
            { key: "p", label: t("col.product"), value: (r) => r.name },
            { key: "r", label: t("col.requests"), num: true, value: (r) => fmt.format(r.requests) },
            { key: "v", label: t("col.pageVisitors"), num: true, value: (r) => fmt.format(r.visitors) },
            { key: "x", label: t("col.per100"), num: true, value: (r) => (r.visitors ? fmt.format(Math.round((r.requests / r.visitors) * 100)) : "") },
          ]}
        >
          <BarList rows={s.products} name={(r) => r.name} value={(r) => r.requests}
            detail={(r) => [
              { label: t("detail.quoteRequests"), value: fmt.format(r.requests) },
              { label: t("detail.openedPage"), value: fmt.format(r.visitors) },
              ...(r.visitors ? [{ label: t("detail.per100"), value: fmt.format(Math.round((r.requests / r.visitors) * 100)) }] : []),
            ]} />
        </ChartCard>
        <ChartCard
          title={t("rq.categories.title")} note={t("rq.categories.note")} loading={loading}
          rows={s.categories} empty={t("rq.categories.empty")}
          columns={[{ key: "c", label: t("col.category"), value: (r) => category(r.category) }, { key: "r", label: t("col.requests"), num: true, value: (r) => fmt.format(r.requests) }]}
        >
          <BarList rows={s.categories} name={(r) => category(r.category)} value={(r) => r.requests} />
        </ChartCard>
      </div>
      <div className="grid-2">
        <ChartCard
          title={t("rq.places.title")} note={t("rq.places.note")} loading={loading}
          rows={s.places} empty={t("rq.places.empty")}
          columns={[{ key: "p", label: t("col.place"), value: placeName }, { key: "r", label: t("col.requests"), num: true, value: (r) => fmt.format(r.requests) }]}
        >
          <BarList rows={s.places} max={8} name={placeName} value={(r) => r.requests} />
        </ChartCard>
        <ChartCard
          title={t("rq.statuses.title")} note={t("rq.statuses.note")} loading={loading}
          rows={[...s.statuses].sort((a, b) => b.requests - a.requests)} empty={t("rq.statuses.empty")}
          columns={[{ key: "s", label: t("col.status"), value: (r) => status(r.status) }, { key: "r", label: t("col.requests"), num: true, value: (r) => fmt.format(r.requests) }]}
        >
          <BarList rows={[...s.statuses].sort((a, b) => b.requests - a.requests)} name={(r) => status(r.status)} value={(r) => r.requests} />
        </ChartCard>
      </div>
    </section>
  );
}
