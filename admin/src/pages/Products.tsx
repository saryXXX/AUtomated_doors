import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Box, Film, Image, Plus } from "lucide-react";
import { api, can, media, when, type Product } from "../api";
import { lang, useT } from "../i18n";
import { useData } from "../useData";
import { useSession } from "../session";

type Row = { slug: string; position: number; data: Product; updatedAt: string; updatedBy: { name: string } | null };

export default function Products() {
  const { me } = useSession();
  const { t } = useT("products");
  const edit = can(me, "editor");
  const { data, error, setData } = useData<Row[]>("/api/products");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const move = async (i: number, by: number) => {
    if (!data) return;
    const next = [...data];
    const [r] = next.splice(i, 1);
    next.splice(i + by, 0, r);
    setData(next);
    setSaving(true);
    try {
      await api("PUT", "/api/products-order", { slugs: next.map((x) => x.slug) });
      setMsg(t("list.orderSaved"));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : t("list.orderNotSaved"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("list.title")}</h1>
          <p>{t("list.intro")}</p>
        </div>
        {edit && <Link to="/products/new" className="btn"><Plus aria-hidden /> {t("list.new")}</Link>}
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      {msg && <p className="small soft" role="status" style={{ marginBottom: "0.75rem" }}>{msg}</p>}
      {data && (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">{t("list.colProduct")}</th>
                  <th scope="col">{t("list.colCategory")}</th>
                  <th scope="col">{t("list.colMedia")}</th>
                  <th scope="col">{t("list.colLastChange")}</th>
                  {edit && <th scope="col"><span className="sr-only">{t("list.colOrder")}</span></th>}
                </tr>
              </thead>
              <tbody>
                {data.map((r, i) => {
                  const p = r.data;
                  const pic = p.photos?.[0]?.src ?? (p.film?.poster);
                  return (
                    <tr key={r.slug}>
                      <td>
                        <Link to={`/products/${r.slug}`} className="row" style={{ textDecoration: "none", flexWrap: "nowrap" }}>
                          <span style={{ width: 56, height: 42, flex: "none", borderRadius: 2, background: "var(--surface-2)", overflow: "hidden" }}>
                            {pic && <img src={media(pic)} alt="" width={56} height={42} style={{ width: 56, height: 42, objectFit: "cover" }} loading="lazy" />}
                          </span>
                          <span>
                            <strong style={{ fontWeight: 600 }}>{(lang === "fr" && p.nameFr) || p.name}</strong>
                            {p.demo && <span className="badge" style={{ marginLeft: "0.5rem" }}>{t("list.sample")}</span>}
                            <br /><span className="small soft">/products/{r.slug}/</span>
                          </span>
                        </Link>
                      </td>
                      <td>{t(`common:category.${p.category}`)}</td>
                      <td>
                        <span className="row" style={{ gap: "0.375rem" }}>
                          <span className="badge" title={t("list.photos")}><Image aria-hidden /> {p.photos?.length ?? 0}<span className="sr-only"> {t("list.photosSr")}</span></span>
                          {p.spin && <span className="badge" title={t("list.ownTurntable")}><Box aria-hidden /> 3D</span>}
                          {p.film && <span className="badge" title={t("list.blenderFilm")}><Film aria-hidden /> {t("list.film")}</span>}
                        </span>
                      </td>
                      <td className="small soft">{when(r.updatedAt)}{r.updatedBy && <><br />{r.updatedBy.name}</>}</td>
                      {edit && (
                        <td className="num" style={{ whiteSpace: "nowrap" }}>
                          <button className="btn btn-quiet btn-small" disabled={i === 0 || saving} onClick={() => move(i, -1)} aria-label={t("list.moveUp", { name: p.name })}><ArrowUp aria-hidden /></button>
                          <button className="btn btn-quiet btn-small" disabled={i === data.length - 1 || saving} onClick={() => move(i, 1)} aria-label={t("list.moveDown", { name: p.name })}><ArrowDown aria-hidden /></button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
