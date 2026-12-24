import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Turntable } from "../components/products/Turntable";
import { categoryById } from "../data/categories";
import { PageHeader } from "../components/layout/Layout";
import { QuoteForm } from "../components/forms/QuoteForm";
import { productBySlug } from "../data/products";
import { useShop } from "../context/store";
import { useTitle } from "../hooks/useTitle";
import { useT } from "../i18n";
import type { CategoryId } from "../types";

const WIDE = "(min-width: 1024px)";

/**
 * The family being asked about stands beside the form and turns to face the visitor when the choice
 * changes. When the request is saved, it turns and opens. Wide screens only: on a phone the form
 * stays light and quick.
 */
function DoorBeside({ category, open }: { category: string; open?: boolean }) {
  const { t } = useT("quote");
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  if (!wide) return null;
  const chosen = categoryById[category as CategoryId];
  const family = chosen?.id ?? "sliding";
  return (
    <figure className="quote-door">
      <Turntable key={family} slug={family} size="m" intro={1} target={open === undefined ? undefined : open ? 0.5 : 1} label={t("door.turning", { name: chosen?.name ?? t("door.default") })} />
      <figcaption className="text-sm text-ink-soft">{chosen ? chosen.name : t("door.empty")}</figcaption>
    </figure>
  );
}

export default function Quote() {
  const { t } = useT("quote");
  useTitle(t("title"));
  const [params] = useSearchParams();
  const cart = useShop((s) => s.cart);
  const product = productBySlug[params.get("product") ?? ""];
  const fromCart = params.get("from") === "cart";
  const items = fromCart ? cart : [];
  const [category, setCategory] = useState<string>(product?.category ?? "");
  const [open, setOpen] = useState<boolean>();

  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="wrap grid gap-12 pb-[var(--section)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <QuoteForm
          initialCategory={product?.category ?? ""}
          initialRequirements={product ? t("interestedIn", { name: product.name }) : ""}
          items={items}
          onCategory={setCategory}
          onSaved={setOpen}
        />
        <aside className="grid content-start gap-4 lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)] lg:self-start lg:border-l lg:border-line lg:pl-10">
          <DoorBeside category={category} open={open} />
          <h2 className="font-display text-xl">{t("next.title")}</h2>
          <ol className="grid gap-4 text-ink-soft">
            <li>{t("next.step1")}</li>
            <li>{t("next.step2")}</li>
            <li>{t("next.step3")}</li>
          </ol>
        </aside>
      </div>
    </>
  );
}
