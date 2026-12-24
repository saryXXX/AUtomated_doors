import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus, Table2, BarChart3 } from "lucide-react";
import { locale, useT } from "../i18n";

export const fmt = new Intl.NumberFormat(locale);
/** A whole-number percentage (12 → "12%", "12 %" in French); sign adds "+" above zero. */
export const percent = (n: number, sign = false) =>
  new Intl.NumberFormat(locale, { style: "percent", signDisplay: sign ? "exceptZero" : "auto" }).format(n / 100);
export const compact = (n: number) => (n >= 10_000 ? new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n) : fmt.format(n));
const dayLabel = (d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/* ------------------------------------------------------------------ card with its table view */
export type Column<R> = { key: string; label: string; num?: boolean; value: (r: R) => ReactNode };

export function ChartCard<R>({ title, note, rows, columns, children, loading, empty, actions }: {
  title: string; note?: string; rows: R[]; columns: Column<R>[]; children: ReactNode; loading?: boolean; empty?: string; actions?: ReactNode;
}) {
  const { t } = useT("charts");
  const [table, setTable] = useState(false);
  const id = useId();
  return (
    <section className="card" aria-labelledby={id}>
      <div className="card-head">
        <div>
          <h2 id={id}>{title}</h2>
          {note && <p>{note}</p>}
        </div>
        <div className="row">
          {actions}
          {rows.length > 0 && (
            <button className="btn btn-quiet btn-small" aria-pressed={table} onClick={() => setTable((t) => !t)}>
              {table ? <BarChart3 aria-hidden /> : <Table2 aria-hidden />} {table ? t("chart") : t("table")}
            </button>
          )}
        </div>
      </div>
      <div className={`chart ${loading ? "is-loading" : ""}`}>
        {!rows.length ? (
          <p className="empty">{empty ?? t("emptyVisits")}</p>
        ) : table ? (
          <div className="table-wrap">
            <table>
              <thead><tr>{columns.map((c) => <th key={c.key} className={c.num ? "num" : ""} scope="col">{c.label}</th>)}</tr></thead>
              <tbody>{rows.map((r, i) => <tr key={i}>{columns.map((c) => <td key={c.key} className={c.num ? "num" : ""}>{c.value(r)}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : children}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ stat tiles */
export function StatTile({ label, value, before, hero, upIsGood = true, text }: {
  label: string; value: number; before?: number; hero?: boolean; upIsGood?: boolean; text?: string;
}) {
  const { t } = useT("charts");
  let delta: ReactNode = null;
  if (before !== undefined) {
    const diff = value - before;
    const pct = before > 0 ? Math.round((diff / before) * 100) : null;
    const good = diff === 0 ? null : (diff > 0) === upIsGood;
    const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus;
    const text = before === 0 && value === 0 ? t("noChange") : pct === null ? t("more", { n: fmt.format(diff) }) : percent(pct, true);
    delta = (
      <span className={`delta ${good ? "up" : ""}`}>
        <Icon aria-hidden /> {text}<span className="sr-only"> {t("vsPrevious")}</span>
      </span>
    );
  }
  return (
    <div className={`kpi ${hero ? "hero" : ""}`}>
      <span className="label">{label}</span>
      <span className="value">{text ?? compact(value)}</span>
      {delta}
    </div>
  );
}

/* ------------------------------------------------------------------ tooltip */
type TipState = { x: number; y: number; title: string; rows: { key?: string; color?: string; label: string; value: string }[] } | null;
function Tip({ tip, width }: { tip: TipState; width: number }) {
  if (!tip) return null;
  const left = Math.min(Math.max(tip.x + 12, 0), Math.max(0, width - 180));
  return (
    <div className="tip" style={{ left, top: Math.max(0, tip.y - 12) }} role="status">
      <div className="t">{tip.title}</div>
      {tip.rows.map((r) => (
        <div className="r" key={r.key ?? r.label}>
          {r.color && <i style={{ background: r.color }} />}<b>{r.value}</b> <span className="soft">{r.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ line chart (one axis) */
export type Series = { key: string; label: string; color: string; values: number[] };

export function LineChart({ days, series, height = 220 }: { days: string[]; series: Series[]; height?: number }) {
  const { t } = useT("charts");
  const [ref, width] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const pad = { l: 44, r: 92, t: 12, b: 28 };
  const w = Math.max(0, width - pad.l - pad.r);
  const h = height - pad.t - pad.b;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const x = (i: number) => pad.l + (days.length < 2 ? w / 2 : (i / (days.length - 1)) * w);
  const y = (v: number) => pad.t + h - (v / top) * h;
  const every = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(w / 72))));
  const pick = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    const i = Math.round(((clientX - r.left - pad.l) / Math.max(1, w)) * (days.length - 1));
    setAt(Math.min(days.length - 1, Math.max(0, i)));
  };
  // End labels: names at the line ends, pushed apart only when they would touch.
  const ends = series.map((s) => ({ s, y: y(s.values.at(-1) ?? 0) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 26) ends[i].y = ends[i - 1].y + 26;
  // Two-line labels stay above the baseline, clear of the day labels under it.
  for (let i = ends.length - 1, limit = pad.t + h - 14; i >= 0; i--, limit -= 26) ends[i].y = Math.min(ends[i].y, i === ends.length - 1 ? limit : Math.min(limit, ends[i + 1].y - 26));
  const tip: TipState = at === null ? null : {
    x: x(at), y: pad.t, title: dayLabel(days[at], { weekday: "short", day: "numeric", month: "long" }),
    rows: series.map((s) => ({ key: s.key, color: s.color, label: s.label, value: fmt.format(s.values[at]) })),
  };
  return (
    <>
      <div className="legend">{series.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.label}</span>)}</div>
      <div ref={ref} style={{ position: "relative" }}>
        {width > 0 && (
          <svg
            width={width} height={height} tabIndex={0} role="img"
            aria-label={t("perDay", { series: series.map((s) => s.label).join(` ${t("and")} `) })}
            onPointerMove={(e) => pick(e.clientX)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              setAt((a) => Math.min(days.length - 1, Math.max(0, (a ?? days.length - 1) + (e.key === "ArrowRight" ? 1 : -1))));
            }}
            style={{ touchAction: "pan-y", outlineOffset: 4 }}
          >
            {ticks.map((v) => (
              <g key={v}>
                <line className={v === 0 ? "baseline" : "gridline"} x1={pad.l} x2={pad.l + w} y1={y(v)} y2={y(v)} />
                <text x={pad.l - 8} y={y(v)} dy="0.32em" textAnchor="end">{compact(v)}</text>
              </g>
            ))}
            {days.map((d, i) => (i % every === 0 || i === days.length - 1) && (i === days.length - 1 || days.length - 1 - i >= every / 2) ? (
              <text key={d} x={x(i)} y={height - 8} textAnchor="middle">{dayLabel(d)}</text>
            ) : null)}
            {at !== null && <line x1={x(at)} x2={x(at)} y1={pad.t} y2={pad.t + h} stroke="var(--axis)" strokeWidth={1} />}
            {series.map((s) => (
              <g key={s.key}>
                <path d={s.values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("")} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={x(s.values.length - 1)} cy={y(s.values.at(-1) ?? 0)} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
                {at !== null && <circle cx={x(at)} cy={y(s.values[at])} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />}
              </g>
            ))}
            {ends.map(({ s, y: ly }) => (
              <text key={s.key} x={pad.l + w + 10} y={ly} dy="0.32em" style={{ fill: "var(--ink)" }}>
                <tspan fontWeight={650}>{fmt.format(s.values.at(-1) ?? 0)}</tspan>
                <tspan x={pad.l + w + 10} dy="1.2em" style={{ fill: "var(--ink-soft)" }}>{s.label.toLocaleLowerCase(locale)}</tspan>
              </text>
            ))}
          </svg>
        )}
        <Tip tip={tip} width={width} />
      </div>
    </>
  );
}

function niceStep(raw: number) {
  if (raw <= 1) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

/* ------------------------------------------------------------------ ranked bars (one hue) */
export function BarList<R>({ rows, name, value, detail, max = 10 }: {
  rows: R[]; name: (r: R) => ReactNode; value: (r: R) => number; detail?: (r: R) => { label: string; value: string }[]; max?: number;
}) {
  const { t } = useT("charts");
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<TipState>(null);
  const shown = rows.slice(0, max);
  const top = Math.max(1, ...shown.map(value));
  const show = (e: { currentTarget: HTMLElement }, r: R) => {
    if (!detail) return;
    const box = ref.current!.getBoundingClientRect();
    const b = e.currentTarget.getBoundingClientRect();
    setTip({ x: b.left - box.left + b.width * 0.4, y: b.bottom - box.top + 16, title: String(textOf(name(r))), rows: detail(r) });
  };
  return (
    <div ref={ref} className="bars" style={{ position: "relative" }} onPointerLeave={() => setTip(null)}>
      {shown.map((r, i) => (
        <div
          key={i} className="bar-row" tabIndex={detail ? 0 : undefined}
          onPointerEnter={(e) => show(e, r)} onFocus={(e) => show(e, r)} onBlur={() => setTip(null)}
          aria-label={detail ? t("shape", { name: textOf(name(r)), value: detail(r).map((d) => `${d.value} ${d.label}`).join(", "), unit: "" }).trim() : undefined}
        >
          <span className="name">{name(r)}</span>
          <span className="track">
            {/* The longest bar leaves room for its number at the tip. */}
            <span className="fill" style={{ width: `calc((100% - 4rem) * ${value(r) / top})` }} />
            <span className="v">{fmt.format(value(r))}</span>
          </span>
        </div>
      ))}
      {rows.length > max && <p className="small soft">{t("moreInTable", { count: rows.length - max })}</p>}
      <Tip tip={tip} width={width} />
    </div>
  );
}
const textOf = (n: ReactNode): string => (typeof n === "string" || typeof n === "number" ? String(n) : "");

/* ------------------------------------------------------------------ tall segmented bar */
export function SegmentBar({ parts }: { parts: { key: string; label: string; value: number; color: string; ink: string }[] }) {
  const { t } = useT("charts");
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <div>
      <div className="segbar" role="img" aria-label={parts.map((p) => `${p.label} ${percent(Math.round((p.value / total) * 100))}`).join(", ")}>
        {parts.filter((p) => p.value > 0).map((p) => {
          const share = p.value / total;
          return (
            <div key={p.key} style={{ flex: `${share} 1 0`, background: p.color, color: p.ink }} title={t("shape", { name: p.label, value: fmt.format(p.value), unit: `(${percent(Math.round(share * 100))})` })}>
              {share >= 0.12 ? percent(Math.round(share * 100)) : ""}
            </div>
          );
        })}
      </div>
      <div className="legend" style={{ marginTop: "0.75rem" }}>
        {parts.map((p) => <span key={p.key}><i className="box" style={{ background: p.color }} />{p.label}</span>)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ hover tooltips for maps */
export function useTip() {
  const [tip, setTip] = useState<TipState>(null);
  return { tip, setTip, Tip };
}

export function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: "200px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

export { useWidth };
