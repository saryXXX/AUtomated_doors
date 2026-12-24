import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Mail, Phone, RefreshCw } from "lucide-react";
import { api, ApiError, can, post, STATUS_LABEL, time, when, words, type RequestDetail, type RequestEvent, type RequestStatus } from "../api";
import { useSession } from "../session";
import { useData } from "../useData";
import { countryName, TN_NAMES } from "../charts/names";
import { StatusBadge } from "./Requests";

const STATUSES = Object.keys(STATUS_LABEL) as RequestStatus[];
const CHANNEL = { email: "by email", phone: "by phone", in_person: "in person" } as const;
const DEVICE: Record<string, string> = { phone: "phone", desktop: "computer", tablet: "tablet" };
const STEP: Record<string, string> = { view: "Opened", cart: "Added to cart", spin: "Turned the door", quote: "Sent the quote request" };

/** The opening line of a reply, in the language the visitor wrote in. */
const greeting = (r: RequestDetail) => (r.locale === "fr" ? `Bonjour ${r.name},\n\n` : `Hello ${r.name},\n\n`);

export default function RequestView() {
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
      setProblem(e instanceof ApiError ? (Object.values(e.fields)[0] ?? e.message) : "That did not work. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  const change = (body: { status?: RequestStatus; assigneeId?: string | null }) => act(() => api("PATCH", `/api/requests/${id}`, body));

  if (error) return <><Back /><p className="note" role="alert">{error}</p></>;
  if (!r) return <><Back /><p className="soft">Loading</p></>;

  const place = [r.city, r.country === "TN" && r.region ? TN_NAMES[r.region] : null, r.country ? countryName(r.country) : null].filter(Boolean);
  return (
    <>
      <Back />
      <div className="page-head">
        <div>
          <h1>{r.name}</h1>
          <p>
            {r.kind === "quote" ? "Quote request" : "Message"} <span className="tnum">{r.ref}</span>, received {when(r.createdAt)}
            {r.locale === "fr" ? ", written in French" : ""}
          </p>
        </div>
        <div className="row">
          <label className="field field-inline">
            <span>Status</span>
            <select className="input input-small" value={r.status} disabled={busy} onChange={(e) => change({ status: e.target.value as RequestStatus })}>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </label>
          <label className="field field-inline">
            <span>Assigned to</span>
            <select className="input input-small" value={r.assignee?.id ?? ""} disabled={busy} onChange={(e) => change({ assigneeId: e.target.value || null })}>
              <option value="">Nobody</option>
              {r.staff.map((s) => <option key={s.id} value={s.id}>{s.id === me.id ? `${s.name} (you)` : s.name}</option>)}
            </select>
          </label>
        </div>
      </div>
      {problem && <p className="note" role="alert" style={{ marginBottom: "1rem" }}>{problem}</p>}

      <div className="req-layout">
        <div className="stack">
          <section className="card req-body" aria-label="The request">
            {r.items.length > 0 && (
              <div>
                <h2>Products</h2>
                <ul className="items-list">
                  {r.items.map((i) => <li key={i.slug}><span>{i.name}</span><span className="tnum soft">× {i.qty}</span></li>)}
                </ul>
              </div>
            )}
            {r.kind === "quote" && (
              <dl className="facts">
                <div><dt>Category</dt><dd>{r.category ? words(r.category) : "Not given"}</dd></div>
                <div><dt>Installation site</dt><dd>{r.location ?? "Not given"}</dd></div>
                {r.products.filter((p) => !r.items.some((i) => i.slug === p)).map((p) => (
                  <div key={p}><dt>Sent from the page of</dt><dd>{r.names[p] ?? words(p)}</dd></div>
                ))}
              </dl>
            )}
            <div>
              <h2>{r.kind === "quote" ? "Project" : "Message"}</h2>
              <p className="quote-text">{r.requirements ?? r.message ?? "No text."}</p>
            </div>
          </section>

          {r.status !== "spam" && <Composer r={r} busy={busy} act={act} />}

          <section className="card" aria-labelledby="hist">
            <h2 id="hist">History</h2>
            <ol className="timeline">
              {[...r.events].reverse().map((e) => <HistoryItem key={e.id} e={e} r={r} busy={busy} act={act} />)}
            </ol>
          </section>
        </div>

        <aside className="stack">
          <section className="card" aria-labelledby="who">
            <h2 id="who">Contact</h2>
            <dl className="facts">
              <div><dt>Email</dt><dd><a href={`mailto:${r.email}?subject=${encodeURIComponent(r.ref)}`} className="row"><Mail size={14} aria-hidden />{r.email}</a></dd></div>
              {r.phone && <div><dt>Phone</dt><dd><a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="row tnum"><Phone size={14} aria-hidden />{r.phone}</a></dd></div>}
              {r.company && <div><dt>Company</dt><dd>{r.company}</dd></div>}
              {place.length > 0 && <div><dt>Sent from</dt><dd>{place.join(", ")}{r.device ? `, on a ${DEVICE[r.device] ?? r.device}` : ""}</dd></div>}
              {r.firstReplyAt && <div><dt>First answer</dt><dd>{when(r.firstReplyAt)}</dd></div>}
            </dl>
            <p className="small soft" style={{ marginTop: "0.75rem" }}>The place comes from the network address and is approximate.</p>
          </section>

          <section className="card" aria-labelledby="journey">
            <h2 id="journey">Before asking</h2>
            {r.journey.length ? (
              <ol className="journey">
                {r.journey.map((j, n) => (
                  <li key={n}>
                    <span className="tnum soft">{time(j.ts)}</span>
                    <span>{STEP[j.kind] ?? j.kind} {j.product ? <b>{r.names[j.product] ?? words(j.product)}</b> : <code>{j.path}</code>}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="small soft">No pages recorded for this visitor on that day. Visits from a browser signed in to this dashboard, or from a copy of the site without visit counting, leave no trail.</p>
            )}
          </section>

          {r.others.length > 0 && (
            <section className="card" aria-labelledby="others">
              <h2 id="others">Other requests from {r.email}</h2>
              <ul className="others">
                {r.others.map((o) => (
                  <li key={o.id}>
                    <Link to={`/requests/${o.id}`} className="tnum">{o.ref}</Link>
                    <span className="small soft">{o.kind === "quote" ? "Quote" : "Message"}, {when(o.createdAt)}</span>
                    <StatusBadge status={o.status} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {can(me, "admin") && (
            <section className="card" aria-labelledby="erase">
              <h2 id="erase">Erase</h2>
              <p className="small soft" style={{ marginBlock: "0.5rem 0.75rem" }}>When someone asks for their data to be removed, delete the request and its history. This cannot be undone.</p>
              <button className="btn btn-danger btn-small" disabled={busy} onClick={async () => {
                if (!confirm(`Delete ${r.ref} from ${r.name} and its history for good?`)) return;
                if (await act(() => api("DELETE", `/api/requests/${r.id}`))) nav("/requests", { replace: true });
              }}>Delete request</button>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

function Back() {
  return <Link to="/requests" className="back small"><ArrowLeft size={14} aria-hidden /> All requests</Link>;
}

type Act = (fn: () => Promise<unknown>) => Promise<boolean | undefined>;

function Composer({ r, busy, act }: { r: RequestDetail; busy: boolean; act: Act }) {
  const [mode, setMode] = useState<"reply" | "note" | "answered">(r.mail ? "reply" : "answered");
  const [text, setText] = useState(() => greeting(r));
  const [note, setNote] = useState("");
  const [channel, setChannel] = useState<"phone" | "email" | "in_person">("phone");
  const [summary, setSummary] = useState("");
  const replyReady = text.trim() && text.trim() !== greeting(r).trim();

  return (
    <section className="card composer" aria-label="Answer">
      <div className="seg" role="group" aria-label="What to do">
        <button aria-pressed={mode === "reply"} onClick={() => setMode("reply")}>Reply by email</button>
        <button aria-pressed={mode === "answered"} onClick={() => setMode("answered")}>Answered elsewhere</button>
        <button aria-pressed={mode === "note"} onClick={() => setMode("note")}>Note</button>
      </div>
      {mode === "reply" && (
        r.mail ? (
          <form onSubmit={async (e) => {
            e.preventDefault();
            if (await act(() => post(`/api/requests/${r.id}/reply`, { body: text }))) setText(greeting(r));
          }}>
            <label className="field">
              <span>To {r.email}{r.locale === "fr" ? ". They wrote in French" : ""}</span>
              <textarea className="input" rows={8} value={text} onChange={(e) => setText(e.target.value)} />
              <span className="hint">Your name, GAAP's signature, the reference and their original request are added below your text.</span>
            </label>
            <button className="btn" disabled={busy || !replyReady}>Send reply</button>
          </form>
        ) : (
          <p className="note">Email replies are not set up yet. Answer from your own mailbox or by phone, then choose Answered elsewhere.</p>
        )
      )}
      {mode === "answered" && (
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (await act(() => post(`/api/requests/${r.id}/answered`, { channel, body: summary }))) setSummary("");
        }}>
          <div className="form-grid">
            <label className="field">
              <span>Answered</span>
              <select className="input" value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)}>
                <option value="phone">By phone</option>
                <option value="email">From my own email</option>
                <option value="in_person">In person</option>
              </select>
            </label>
          </div>
          <label className="field">
            <span>What was said <span className="hint">(optional, only staff see it)</span></span>
            <textarea className="input" rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
          </label>
          <button className="btn" disabled={busy}>Mark as answered</button>
        </form>
      )}
      {mode === "note" && (
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (await act(() => post(`/api/requests/${r.id}/notes`, { body: note }))) setNote("");
        }}>
          <label className="field">
            <span>Note for the team <span className="hint">(the customer never sees it)</span></span>
            <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button className="btn" disabled={busy || !note.trim()}>Add note</button>
        </form>
      )}
    </section>
  );
}

function HistoryItem({ e, r, busy, act }: { e: RequestEvent; r: RequestDetail; busy: boolean; act: Act }) {
  const who = e.author?.name ?? "The site";
  let head: React.ReactNode;
  switch (e.type) {
    case "received":
      head = <>{r.kind === "quote" ? "Quote request" : "Message"} received{e.data?.spam ? <span className="soft">. Marked as spam: {e.data.spam}</span> : null}</>;
      break;
    case "note":
      head = <><b>{who}</b> added a note</>;
      break;
    case "reply":
      head = <><b>{who}</b> answered {CHANNEL[e.data?.channel ?? "email"]}{e.mail ? <> <MailState e={e} /></> : null}</>;
      break;
    case "status":
      head = <><b>{who}</b> changed the status to {STATUS_LABEL[(e.data?.to ?? "new") as RequestStatus]}</>;
      break;
    case "assign":
      head = e.data?.to ? <><b>{who}</b> gave it to {e.data.to}</> : <><b>{who}</b> removed the assignment</>;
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
          <span className="small error">{e.mailError ?? "The email server refused it."}</span>
          {r.mail && <button className="btn btn-ghost btn-small" disabled={busy} onClick={() => act(() => post(`/api/requests/${r.id}/events/${e.id}/resend`))}><RefreshCw aria-hidden /> Send again</button>}
        </div>
      )}
    </li>
  );
}

function MailState({ e }: { e: RequestEvent }) {
  if (e.mail === "sent") return <span className="badge ok">Delivered to the mail server</span>;
  if (e.mail === "failed") return <span className="badge bad">Not sent</span>;
  return <span className="badge">Sending</span>;
}
