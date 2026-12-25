import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "../useData";
import { when } from "../api";
import { StatTile, fmt } from "../charts/charts";
import { countryName, TN_NAMES } from "../charts/names";
import { useT } from "../i18n";

export type VisitorRow = {
  ip: string; firstSeen: string; lastSeen: string; days: number; views: number; products: number; quotes: number; requests: number;
  network: string | null; asn: number | null; country: string | null; region: string | null; city: string | null; device: string | null; local: boolean;
};
type Visitors = { range: { from: string; to: string; days: number }; keepDays: number; totals: { addresses: number; returning: number }; rows: VisitorRow[] };

// Addresses are kept 90 days, so longer periods would show nothing more.
const PRESETS = [7, 30, 90];
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(new Date());
const minus = (d: string, n: number) => new Date(Date.parse(d) - n * 86400_000).toISOString().slice(0, 10);

/** "Sfax, Tunisie" from what the location database gave. */
export function placeOf(v: { country: string | null; region: string | null; city: string | null }) {
  const region = v.country === "TN" && v.region ? TN_NAMES[v.region] ?? v.region : v.region;
  const near = v.city ?? region;
  return [near, v.country ? countryName(v.country) : null].filter(Boolean).join(", ");
}

/** The address, and the network it belongs to, or the local-test label. */
export function Network({ v }: { v: { network: string | null; asn: number | null; local: boolean } }) {
  const { t } = useT("visitors");
  if (v.local) return <span className="badge">{t("local")}</span>;
  return <span className="small soft">{v.network ?? t("unknownNetwork")}{v.asn ? <span className="tnum"> (AS{v.asn})</span> : null}</span>;
}

export default function Visitors() {
  const { t } = useT("visitors");
  const [days, setDays] = useState(30);
  const [returning, setReturning] = useState(false);
  const to = useMemo(today, []);
  const q = `from=${minus(to, days - 1)}&to=${to}${returning ? "&returning=1" : ""}`;
  const { data, error, loading } = useData<Visitors>(`/api/visitors?${q}`);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("title")}</h1>
          <p>{t("intro", { days: data?.keepDays ?? 90 })}</p>
          <p className="kpi-note">{t("shared")}</p>
        </div>
      </div>
      <div className="filters">
        <div className="seg" role="group" aria-label={t("period")}>
          {PRESETS.map((n) => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>{t(`overview:presets.${n}`)}</button>)}
        </div>
        <div className="seg" role="group" aria-label={t("show")}>
          <button aria-pressed={!returning} onClick={() => setReturning(false)}>{t("all")}</button>
          <button aria-pressed={returning} onClick={() => setReturning(true)}>{t("onlyReturning")}</button>
        </div>
        {loading && data && <span className="small soft" role="status">{t("overview:updating")}</span>}
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      {!data ? (!error && <p className="soft">{t("loading")}</p>) : (
        <div className="stack">
          <div className="kpis">
            <StatTile label={t("kpi.addresses")} value={data.totals.addresses} />
            <StatTile label={t("kpi.returning")} value={data.totals.returning} />
          </div>
          <section className="card" style={{ padding: 0 }}>
            {data.rows.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>{t("col.address")}</th><th>{t("col.place")}</th>
                      <th className="num">{t("col.days")}</th><th className="num">{t("col.views")}</th><th className="num">{t("col.requests")}</th>
                      <th>{t("col.last")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((v) => (
                      <tr key={v.ip}>
                        <td>
                          <Link to={`/visitors/${encodeURIComponent(v.ip)}`} className="tnum" style={{ overflowWrap: "anywhere" }}>{v.ip}</Link>
                          <br /><Network v={v} />
                        </td>
                        <td className="small">{placeOf(v)}</td>
                        <td className="num tnum">{v.days > 1 ? <b>{fmt.format(v.days)}</b> : fmt.format(v.days)}</td>
                        <td className="num tnum">{fmt.format(v.views)}</td>
                        <td className="num tnum">{v.requests ? <b>{fmt.format(v.requests)}</b> : 0}</td>
                        <td className="small soft" style={{ whiteSpace: "nowrap" }}>{when(v.lastSeen)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="soft" style={{ padding: "1rem 1.25rem" }}>{t("empty")}</p>
            )}
          </section>
          {data.rows.length >= 300 && <p className="small soft">{t("more")}</p>}
          <p className="small soft">{t("source")}</p>
        </div>
      )}
    </>
  );
}
