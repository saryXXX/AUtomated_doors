import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useData } from "../useData";
import { locale, useT } from "../i18n";
import { time, when, words, type RequestStatus } from "../api";
import { StatusBadge } from "./Requests";
import { Network, placeOf } from "./Visitors";

type Visit = {
  ts: string; kind: "view" | "quote" | "cart" | "spin"; path: string; product: string | null; referrer: string | null; device: string | null;
  country: string | null; region: string | null; city: string | null; network: string | null; asn: number | null;
};
type Detail = {
  ip: string; local: boolean; keepDays: number; visits: Visit[]; names: Record<string, string>;
  requests: { id: string; ref: string; kind: "quote" | "contact"; status: RequestStatus; name: string; createdAt: string }[];
};

const STEPS = ["view", "cart", "spin", "quote"];
const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(new Date(iso));
const dayName = (day: string) => new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(new Date(day));

export default function VisitorView() {
  const { t } = useT("visitors");
  const { ip = "" } = useParams();
  const { data: d, error } = useData<Detail>(`/api/visitors/${encodeURIComponent(ip)}`);
  const back = <Link to="/visitors" className="back small"><ArrowLeft size={14} aria-hidden /> {t("detail.back")}</Link>;
  if (error) return <>{back}<p className="note" role="alert">{error}</p></>;
  if (!d) return <>{back}<p className="soft">{t("loading")}</p></>;

  // Newest day first, each day's visits in the order they happened.
  const days = new Map<string, Visit[]>();
  for (const v of d.visits) days.set(dayOf(v.ts), [v, ...(days.get(dayOf(v.ts)) ?? [])]);
  const latest = d.visits[0];
  const first = d.visits.at(-1);
  return (
    <>
      {back}
      <div className="page-head">
        <div>
          <h1 className="tnum" style={{ overflowWrap: "anywhere" }}>{d.ip}</h1>
          <p>
            <Network v={{ network: latest?.network ?? null, asn: latest?.asn ?? null, local: d.local }} />
            {latest && placeOf(latest) && <span className="small soft">, {placeOf(latest)}</span>}
          </p>
          {first && <p className="kpi-note">{t("detail.firstSeen", { when: when(first.ts) })}. {t("detail.days", { count: days.size })}.</p>}
        </div>
      </div>
      <div className="stack">
        {d.requests.length > 0 && (
          <section className="card" aria-labelledby="asked">
            <h2 id="asked">{t("detail.requests")}</h2>
            <ul className="others">
              {d.requests.map((r) => (
                <li key={r.id}>
                  <Link to={`/requests/${r.id}`} className="tnum">{r.ref}</Link>
                  <span className="small soft">{r.name}, {when(r.createdAt)}</span>
                  <StatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="card" aria-labelledby="visits">
          <h2 id="visits">{t("detail.visits")}</h2>
          {[...days].map(([day, visits]) => (
            <div key={day} style={{ marginTop: "1.25rem" }}>
              <h3 className="small" style={{ fontWeight: 600 }}>{dayName(day)}</h3>
              <ol className="journey">
                {visits.map((v, n) => (
                  <li key={n}>
                    <span className="tnum soft">{time(v.ts)}</span>
                    <span>
                      {STEPS.includes(v.kind) ? t(`requests:view.step.${v.kind}`) : v.kind}{" "}
                      {v.product ? <b>{d.names[v.product] ?? words(v.product)}</b> : <code>{v.path}</code>}
                      {v.referrer && <span className="soft"> {t("detail.from", { site: v.referrer })}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </section>
        <p className="small soft">{t("detail.kept", { days: d.keepDays })}</p>
      </div>
    </>
  );
}
