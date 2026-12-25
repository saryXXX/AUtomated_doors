import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Mail, Phone, RefreshCw } from "lucide-react";
import { api, ApiError, can, post, STATUS_LABEL, time, when, words, type RequestDetail, type RequestEvent, type RequestStatus } from "../api";
import { useSession } from "../session";
import { useData } from "../useData";
import { countryName, TN_NAMES } from "../charts/names";
import { StatusBadge } from "./Requests";
import { Network } from "./Visitors";
import { locale } from "../i18n";
import { t as tr, useT } from "../i18n";

const STATUSES = Object.keys(STATUS_LABEL) as RequestStatus[];
const DEVICES = ["phone", "desktop", "tablet"];
const STEPS = ["view", "cart", "spin", "quote"];
/** The reason the server stores for a request caught as spam, in the dashboard's language when known. */
const SPAM_REASON: Record<string, string> = { "sent faster than a person types": "history.spamFast" };

/** A product family id in the dashboard's language; ids outside the list keep their words. */
const category = (id: string) => {
  const name = tr(`common:category.${id}`);
  return name === `category.${id}` ? words(id) : name;
};

/** The opening line of a reply, in the language the visitor wrote in. */
const greeting = (r: RequestDetail) => (r.locale === "fr" ? `Bonjour ${r.name},\n\n` : `Hello ${r.name},\n\n`);

export default function RequestView() {
  const { t, rich } = useT("requests");
  const { id } = useParams();
  const { me } = useSession();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  // Refresh while an email is on its way, to show when it leaves.
  const [sending, setSending] = useState(false);
  const { data: r, error, reload } = useData<RequestDetail>(`/api/requests/${id}`, { every: sending ? 5000 : undefined });
  const queued = !!r?.events.some((e) => e.mail === "queued");
  if (queued !== sending) setSending(queued);

  async function act(fn: () => Promise<unknown>) {
    setBusy(true);
    setProblem("");
    try {
      await fn();
      window.dispatchEvent(new Event("gaap:requests"));
      await reload();
      return true;
    } catch (e) {
      setProblem(e instanceof ApiError ? (Object.values(e.fields)[0] ?? e.message) : t("view.failed"));
      return false;
    } finally {
      setBusy(false);
    }
  }
  const change = (body: { status?: RequestStatus; assigneeId?: string | null }) => act(() => api("PATCH", `/api/requests/${id}`, body));

  if (error) return <><Back /><p className="note" role="alert">{error}</p></>;
  if (!r) return <><Back /><p className="soft">{t("loading")}</p></>;

  const place = [r.city, r.country === "TN" && r.region ? TN_NAMES[r.region] : null, r.country ? countryName(r.country) : null].filter(Boolean);
  return (
    <>
      <Back />
      <div className="page-head">
        <div>
          <h1>{r.name}</h1>
          <p>
            {rich(r.kind === "quote" ? "view.head.quote" : "view.head.contact", { ref: (s) => <span className="tnum">{s}</span> }, { ref: r.ref, when: when(r.createdAt) })}
            {r.locale === "fr" ? t("view.head.french") : ""}
          </p>
        </div>
        <div className="row">
          <label className="field field-inline">
            <span>{t("view.status")}</span>
            <select className="input input-small" value={r.status} disabled={busy} onChange={(e) => change({ status: e.target.value as RequestStatus })}>
              {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
            </select>
          </label>
          <label className="field field-inline">
            <span>{t("view.assignedTo")}</span>
            <select className="input input-small" value={r.assignee?.id ?? ""} disabled={busy} onChange={(e) => change({ assigneeId: e.target.value || null })}>
              <option value="">{t("view.nobody")}</option>
              {r.staff.map((s) => <option key={s.id} value={s.id}>{s.id === me.id ? t("view.you", { name: s.name }) : s.name}</option>)}
            </select>
          </label>
        </div>
      </div>
      {problem && <p className="note" role="alert" style={{ marginBottom: "1rem" }}>{problem}</p>}

      <div className="req-layout">
        <div className="stack">
          <section className="card req-body" aria-label={t("view.theRequest")}>
            {r.items.length > 0 && (
              <div>
                <h2>{t("view.products")}</h2>
                <ul className="items-list">
                  {r.items.map((i) => <li key={i.slug}><span>{i.name}</span><span className="tnum soft">× {i.qty}</span></li>)}
                </ul>
              </div>
            )}
            {r.kind === "quote" && (
              <dl className="facts">
                <div><dt>{t("view.category")}</dt><dd>{r.category ? category(r.category) : t("view.notGiven")}</dd></div>
                <div><dt>{t("view.site")}</dt><dd>{r.location ?? t("view.notGiven")}</dd></div>
                {r.products.filter((p) => !r.items.some((i) => i.slug === p)).map((p) => (
                  <div key={p}><dt>{t("view.fromPage")}</dt><dd>{r.names[p] ?? words(p)}</dd></div>
                ))}
              </dl>
            )}
            <div>
              <h2>{r.kind === "quote" ? t("view.project") : t("message")}</h2>
              <p className="quote-text">{r.requirements ?? r.message ?? t("view.noText")}</p>
            </div>
          </section>

          {r.status !== "spam" && <Composer r={r} busy={busy} act={act} />}

          <section className="card" aria-labelledby="hist">
            <h2 id="hist">{t("view.history")}</h2>
            <ol className="timeline">
              {[...r.events].reverse().map((e) => <HistoryItem key={e.id} e={e} r={r} busy={busy} act={act} />)}
            </ol>
          </section>
        </div>

        <aside className="stack">
          <section className="card" aria-labelledby="who">
            <h2 id="who">{t("view.contact")}</h2>
            <dl className="facts">
              <div><dt>{t("view.email")}</dt><dd><a href={`mailto:${r.email}?subject=${encodeURIComponent(r.ref)}`} className="row"><Mail size={14} aria-hidden />{r.email}</a></dd></div>
              {r.phone && <div><dt>{t("view.phone")}</dt><dd><a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="row tnum"><Phone size={14} aria-hidden />{r.phone}</a></dd></div>}
              {r.company && <div><dt>{t("view.company")}</dt><dd>{r.company}</dd></div>}
              {place.length > 0 && <div><dt>{t("view.sentFrom")}</dt><dd>{place.join(", ")}{r.device ? `, ${DEVICES.includes(r.device) ? t(`view.on.${r.device}`) : t("view.on.other", { device: r.device })}` : ""}</dd></div>}
              {r.firstReplyAt && <div><dt>{t("view.firstAnswer")}</dt><dd>{when(r.firstReplyAt)}</dd></div>}
            </dl>
            <p className="small soft" style={{ marginTop: "0.75rem" }}>{t("view.placeNote")}</p>
          </section>

          {r.address && (
            <section className="card" aria-labelledby="address">
              <h2 id="address">{t("view.address.title")}</h2>
              <p style={{ marginTop: "0.5rem" }}><span className="tnum" style={{ overflowWrap: "anywhere" }}>{r.address.ip}</span><br /><Network v={r.address} /></p>
              <p className="small" style={{ marginTop: "0.5rem" }}>
                {r.address.days && r.address.firstSeen
                  ? t("view.address.earlier", { count: r.address.days, when: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Africa/Tunis" }).format(new Date(r.address.firstSeen)) })
                  : t("view.address.noEarlier")}
              </p>
              <p className="small" style={{ marginTop: "0.5rem" }}><Link to={`/visitors/${encodeURIComponent(r.address.ip)}`}>{t("view.address.all")}</Link></p>
              <p className="small soft" style={{ marginTop: "0.75rem" }}>{t("view.address.adminOnly")}</p>
            </section>
          )}

          <section className="card" aria-labelledby="journey">
            <h2 id="journey">{t("view.journey")}</h2>
            {r.journey.length ? (
              <ol className="journey">
                {r.journey.map((j, n) => (
                  <li key={n}>
                    <span className="tnum soft">{time(j.ts)}</span>
                    <span>{STEPS.includes(j.kind) ? t(`view.step.${j.kind}`) : j.kind} {j.product ? <b>{r.names[j.product] ?? words(j.product)}</b> : <code>{j.path}</code>}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="small soft">{t("view.noJourney")}</p>
            )}
          </section>

          {r.others.length > 0 && (
            <section className="card" aria-labelledby="others">
              <h2 id="others">{t("view.others", { email: r.email })}</h2>
              <ul className="others">
                {r.others.map((o) => (
                  <li key={o.id}>
                    <Link to={`/requests/${o.id}`} className="tnum">{o.ref}</Link>
                    <span className="small soft">{o.kind === "quote" ? t("quote") : t("message")}, {when(o.createdAt)}</span>
                    <StatusBadge status={o.status} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {can(me, "admin") && (
            <section className="card" aria-labelledby="erase">
              <h2 id="erase">{t("view.erase.title")}</h2>
              <p className="small soft" style={{ marginBlock: "0.5rem 0.75rem" }}>{t("view.erase.text")}</p>
              <button className="btn btn-danger btn-small" disabled={busy} onClick={async () => {
                if (!confirm(t("view.erase.confirm", { ref: r.ref, name: r.name }))) return;
                if (await act(() => api("DELETE", `/api/requests/${r.id}`))) nav("/requests", { replace: true });
              }}>{t("view.erase.button")}</button>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

function Back() {
  const { t } = useT("requests");
  return <Link to="/requests" className="back small"><ArrowLeft size={14} aria-hidden /> {t("view.back")}</Link>;
}

type Act = (fn: () => Promise<unknown>) => Promise<boolean | undefined>;

function Composer({ r, busy, act }: { r: RequestDetail; busy: boolean; act: Act }) {
  const { t } = useT("requests");
  const [mode, setMode] = useState<"reply" | "note" | "answered">(r.mail ? "reply" : "answered");
  const [text, setText] = useState(() => greeting(r));
  const [note, setNote] = useState("");
  const [channel, setChannel] = useState<"phone" | "email" | "in_person">("phone");
  const [summary, setSummary] = useState("");
  const replyReady = text.trim() && text.trim() !== greeting(r).trim();

  return (
    <section className="card composer" aria-label={t("composer.label")}>
      <div className="seg" role="group" aria-label={t("composer.whatToDo")}>
        <button aria-pressed={mode === "reply"} onClick={() => setMode("reply")}>{t("composer.reply")}</button>
        <button aria-pressed={mode === "answered"} onClick={() => setMode("answered")}>{t("composer.elsewhere")}</button>
        <button aria-pressed={mode === "note"} onClick={() => setMode("note")}>{t("composer.note")}</button>
      </div>
      {mode === "reply" && (
        r.mail ? (
          <form onSubmit={async (e) => {
            e.preventDefault();
            if (await act(() => post(`/api/requests/${r.id}/reply`, { body: text }))) setText(greeting(r));
          }}>
            <label className="field">
              <span>{t("composer.to", { email: r.email })}{r.locale === "fr" ? t("composer.toFrench") : ""}</span>
              <textarea className="input" rows={8} value={text} onChange={(e) => setText(e.target.value)} />
              <span className="hint">{t("composer.replyHint")}</span>
            </label>
            <button className="btn" disabled={busy || !replyReady}>{t("composer.send")}</button>
          </form>
        ) : (
          <p className="note">{t("composer.mailOff")}</p>
        )
      )}
      {mode === "answered" && (
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (await act(() => post(`/api/requests/${r.id}/answered`, { channel, body: summary }))) setSummary("");
        }}>
          <div className="form-grid">
            <label className="field">
              <span>{t("composer.answered")}</span>
              <select className="input" value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)}>
                <option value="phone">{t("composer.channel.phone")}</option>
                <option value="email">{t("composer.channel.email")}</option>
                <option value="in_person">{t("composer.channel.in_person")}</option>
              </select>
            </label>
          </div>
          <label className="field">
            <span>{t("composer.said")} <span className="hint">{t("composer.saidHint")}</span></span>
            <textarea className="input" rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
          </label>
          <button className="btn" disabled={busy}>{t("composer.markAnswered")}</button>
        </form>
      )}
      {mode === "note" && (
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (await act(() => post(`/api/requests/${r.id}/notes`, { body: note }))) setNote("");
        }}>
          <label className="field">
            <span>{t("composer.noteLabel")} <span className="hint">{t("composer.noteHint")}</span></span>
            <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button className="btn" disabled={busy || !note.trim()}>{t("composer.addNote")}</button>
        </form>
      )}
    </section>
  );
}

function HistoryItem({ e, r, busy, act }: { e: RequestEvent; r: RequestDetail; busy: boolean; act: Act }) {
  const { t, rich } = useT("requests");
  const who = e.author?.name ?? t("history.site");
  const b = { b: (s: string) => <b>{s}</b> };
  let head: React.ReactNode;
  switch (e.type) {
    case "received":
      head = <>{t(r.kind === "quote" ? "history.received.quote" : "history.received.contact")}{e.data?.spam ? <span className="soft">{t("history.spam", { reason: SPAM_REASON[e.data.spam] ? t(SPAM_REASON[e.data.spam]) : e.data.spam })}</span> : null}</>;
      break;
    case "note":
      head = rich("history.note", b, { who });
      break;
    case "reply":
      head = <>{rich("history.reply", b, { who, channel: t(`history.channel.${e.data?.channel ?? "email"}`) })}{e.mail ? <> <MailState e={e} /></> : null}</>;
      break;
    case "status":
      head = rich("history.status", b, { who, status: t(`status.${(e.data?.to ?? "new") as RequestStatus}`) });
      break;
    case "assign":
      head = e.data?.to ? rich("history.assign", b, { who, to: e.data.to }) : rich("history.unassign", b, { who });
      break;
  }
  return (
    <li className={`ev ev-${e.type}`}>
      <div className="ev-head">
        <span>{head}</span>
        <span className="small soft tnum">{when(e.createdAt)}</span>
      </div>
      {e.body && <p className="ev-body">{e.body}</p>}
      {e.mail === "failed" && (
        <div className="row" style={{ marginTop: "0.5rem" }}>
          <span className="small error">{e.mailError ?? t("history.refused")}</span>
          {r.mail && <button className="btn btn-ghost btn-small" disabled={busy} onClick={() => act(() => post(`/api/requests/${r.id}/events/${e.id}/resend`))}><RefreshCw aria-hidden /> {t("history.sendAgain")}</button>}
        </div>
      )}
    </li>
  );
}

function MailState({ e }: { e: RequestEvent }) {
  const { t } = useT("requests");
  if (e.mail === "sent") return <span className="badge ok">{t("history.mail.sent")}</span>;
  if (e.mail === "failed") return <span className="badge bad">{t("history.mail.failed")}</span>;
  return <span className="badge">{t("history.mail.sending")}</span>;
}
