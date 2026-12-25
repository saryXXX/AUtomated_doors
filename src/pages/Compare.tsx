import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { Turntable, makeSync } from "../components/products/Turntable";
import { MQ } from "../lib/motion";
import "./compare.css";
import { PriceTag } from "../components/products/ProductCard";
import { showPrices } from "../data/pricing";
import { productBySlug } from "../data/products";
import { categoryById } from "../data/categories";
import { useShop, COMPARE_MAX } from "../context/store";
import { useTitle } from "../hooks/useTitle";
import { useT } from "../i18n";

export default function Compare() {
  const { t } = useT("compare");
  useTitle(t("common:shop.compare"));
  const compare = useShop((s) => s.compare);
  const toggle = useShop((s) => s.toggleCompare);
  const items = compare.map((s) => productBySlug[s]).filter(Boolean);
  const labels = [...new Set(items.flatMap((p) => p.specs.map((s) => s.label)))];
  // One turn shared by every product on the page: drag any of them and they all turn, at the same angle.
  const sync = useMemo(() => makeSync(), []);
  const [diffOnly, setDiffOnly] = useState(false);
  const still = window.matchMedia(MQ.reduced).matches;

  const NOT = t("notListed");
  const rows = [
    { label: t("family"), values: items.map((p) => categoryById[p.category].name), cells: items.map((p) => categoryById[p.category].name) as React.ReactNode[] },
    ...(!showPrices ? [] : [{ label: t("price"), values: items.map((p) => (p.purchase === "quote" || p.priceMinor == null ? "quote" : String(p.priceMinor))), cells: items.map((p) => <PriceTag key={p.slug} product={p} />) }]),
    ...labels.map((label) => {
      const values = items.map((p) => p.specs.find((s) => s.label === label)?.value ?? NOT);
      return { label, values, cells: values.map((v) => (v === NOT ? <span className="text-ink-soft">{NOT}</span> : v)) as React.ReactNode[] };
    }),
  ].map((r) => ({ ...r, same: r.values.every((v) => v === r.values[0]) }));
  const differing = rows.filter((r) => !r.same).length;

  if (items.length < 2) {
    return (
      <PageHeader title={t("heading")} intro={t("intro", { max: COMPARE_MAX })}>
        <Link to="/products" className="btn btn-primary mt-8">{t("choose")}</Link>
      </PageHeader>
    );
  }

  return (
    <>
      <PageHeader title={t("heading")} />
      <div className="wrap mb-6 flex flex-wrap items-center justify-between gap-4">
        <label className="compare-switch">
          <input type="checkbox" role="switch" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} />
          <span aria-hidden="true" className="compare-switch-track" />
          {t("diffOnly")} <span className="tnum text-ink-soft">{t("differ", { count: differing, total: rows.length })}</span>
        </label>
        <p className="text-sm text-ink-soft">{t("dragHint")}</p>
      </div>
      <div className="wrap overflow-x-auto pb-[var(--section)]">
        <table className="w-full min-w-[40rem] table-fixed border-collapse text-left">
          <caption className="sr-only">{t("caption")}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-48 align-bottom text-sm font-semibold text-ink-soft">{t("product")}</th>
              {items.map((p, i) => (
                <th key={p.slug} scope="col" className="px-4 pb-4 align-bottom font-normal">
                  <Turntable slug={p.slug} size="m" sync={sync} auto={i === 0 && !still ? 14 : 0} label={t("turning", { name: p.name })} className="compare-stage mb-3" />
                  <Link to={`/products/${p.slug}`} className="font-display text-lg font-semibold hover:underline">{p.name}</Link>
                  <button type="button" className="btn-quiet mt-1 block text-sm" onClick={() => toggle(p.slug)}>{t("remove")}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={`divide-y divide-line border-y border-line ${diffOnly ? "is-diff" : ""}`}>
            {rows.map((r) => (
              <tr key={r.label} className={r.same ? "is-same" : "is-diff-row"} hidden={diffOnly && r.same}>
                <th scope="row" className="py-3 pr-4 font-normal text-ink-soft">{r.label}</th>
                {r.cells.map((c, i) => (
                  <td key={items[i].slug} className="px-4 py-3">{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
