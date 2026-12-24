import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Box, Film, Image, Plus } from "lucide-react";
import { api, can, media, when, words, type Product } from "../api";
import { useData } from "../useData";
import { useSession } from "../session";

type Row = { slug: string; position: number; data: Product; updatedAt: string; updatedBy: { name: string } | null };

export default function Products() {
  const { me } = useSession();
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
      setMsg("Order saved. It goes live with the next publish.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "The order was not saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <p>Changes are saved here and go live on the site when someone presses Publish.</p>
        </div>
        {edit && <Link to="/products/new" className="btn"><Plus aria-hidden /> New product</Link>}
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      {msg && <p className="small soft" role="status" style={{ marginBottom: "0.75rem" }}>{msg}</p>}
      {data && (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Category</th>
                  <th scope="col">Media</th>
                  <th scope="col">Last change</th>
                  {edit && <th scope="col"><span className="sr-only">Order</span></th>}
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
                            <strong style={{ fontWeight: 600 }}>{p.name}</strong>
                            {p.demo && <span className="badge" style={{ marginLeft: "0.5rem" }}>Sample</span>}
                            <br /><span className="small soft">/products/{r.slug}/</span>
                          </span>
                        </Link>
                      </td>
                      <td>{words(p.category)}</td>
                      <td>
                        <span className="row" style={{ gap: "0.375rem" }}>
                          <span className="badge" title="Photos"><Image aria-hidden /> {p.photos?.length ?? 0}<span className="sr-only"> photos</span></span>
                          {p.spin && <span className="badge" title="Own turntable"><Box aria-hidden /> 3D</span>}
                          {p.film && <span className="badge" title="Blender film"><Film aria-hidden /> Film</span>}
                        </span>
                      </td>
                      <td className="small soft">{when(r.updatedAt)}{r.updatedBy && <><br />{r.updatedBy.name}</>}</td>
                      {edit && (
                        <td className="num" style={{ whiteSpace: "nowrap" }}>
                          <button className="btn btn-quiet btn-small" disabled={i === 0 || saving} onClick={() => move(i, -1)} aria-label={`Move ${p.name} up`}><ArrowUp aria-hidden /></button>
                          <button className="btn btn-quiet btn-small" disabled={i === data.length - 1 || saving} onClick={() => move(i, 1)} aria-label={`Move ${p.name} down`}><ArrowDown aria-hidden /></button>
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
