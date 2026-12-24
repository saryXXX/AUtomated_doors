import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Box, Clapperboard, ImagePlus, Plus, Trash2, Upload, X } from "lucide-react";
import { ApiError, api, can, get, media, post, upload, when, words, type Door, type Options, type Photo, type Product, type RenderJob } from "../api";
import { useData } from "../useData";
import { useSession } from "../session";

const BLANK: Product = {
  slug: "", name: "", category: "sliding", purchase: "quote", summary: "", description: "", drawing: "sliding",
  specs: [], industries: [], demo: false,
};
const DOOR: Door = { type: "sliding", widthMm: 1800, heightMm: 2200, finish: "natural-anodised", glazing: "clear", marking: true };
const MOTION_TEXT: Record<Photo["motion"], string> = {
  "push-in": "Push in toward the point",
  drift: "Drift across",
  reveal: "Pull back from the point",
  still: "Still",
};

type Asset = { id: string; status: "queued" | "processing" | "ready" | "failed"; error: string | null; meta: Record<string, unknown> };

/** Waits for an upload to be processed by the server. */
async function settle(id: string, onProgress: (p: number) => void): Promise<Asset> {
  for (;;) {
    const a = await get<Asset>(`/api/media/${id}`);
    if (a.status === "ready" || a.status === "failed") return a;
    onProgress(Number(a.meta.progress ?? 0) / 100);
    await new Promise((r) => setTimeout(r, 1500));
  }
}

function Section({ title, intro, children, aside }: { title: string; intro?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>{title}</h2>
          {intro && <p>{intro}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export default function ProductEdit() {
  const { slug } = useParams();
  const isNew = !slug;
  const nav = useNavigate();
  const { me } = useSession();
  const editor = can(me, "editor");
  const opts = useData<Options>("/api/products/options").data;
  const [draft, setDraft] = useState<Product | null>(isNew ? BLANK : null);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  // A new product's address follows its name until someone edits the address by hand.
  const dirtySlug = useRef(!isNew);

  useEffect(() => {
    if (isNew) return;
    get<{ data: Product }>(`/api/products/${slug}`).then((r) => setDraft(r.data), (e) => setLoadError(e.message));
  }, [slug, isNew]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<Product>) => {
    setDraft((d) => ({ ...d!, ...patch }));
    setDirty(true);
  };

  // A finished render changes the product on the server: take its media into the draft.
  const takeRendered = async () => {
    if (!slug) return;
    const fresh = (await get<{ data: Product }>(`/api/products/${slug}`)).data;
    setDraft((d) => d && {
      ...d,
      spin: fresh.spin, film: fresh.film,
      photos: d.photos?.map((p) => ({ ...p, clip: fresh.photos?.find((f) => f.asset === p.asset)?.clip ?? p.clip })),
    });
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setErrors({});
    setMsg("");
    try {
      const body = { ...draft, priceMinor: draft.purchase === "standard" ? draft.priceMinor : undefined };
      const saved = isNew ? await post<Product>("/api/products", body) : await api<Product>("PUT", `/api/products/${slug}`, body);
      setDraft(saved);
      setDirty(false);
      setMsg("Saved. It goes live with the next publish.");
      if (saved.slug !== slug) nav(`/products/${saved.slug}`, { replace: true });
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fields);
        setMsg(e.message);
      } else setMsg("Not saved. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!draft || !confirm(`Delete ${draft.name}? It disappears from the site at the next publish.`)) return;
    try {
      await api("DELETE", `/api/products/${slug}`);
      setDirty(false);
      nav("/products");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Not deleted.");
    }
  };

  if (loadError) return <p className="note" role="alert">{loadError}</p>;
  if (!draft || !opts) return <p className="soft">Loading</p>;
  const err = (k: string) => errors[k] && <p className="error" id={`e-${k}`}>{errors[k]}</p>;
  const bad = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `e-${k}` : undefined });

  return (
    <>
      <div className="page-head">
        <div>
          <Link to="/products" className="row small soft" style={{ textDecoration: "none", marginBottom: "0.5rem" }}><ArrowLeft size={14} aria-hidden /> Products</Link>
          <h1>{isNew ? "New product" : draft.name || "Untitled"}</h1>
          {!isNew && <p><a href={`/products/${slug}/`} target="_blank" rel="noreferrer">See the live page</a> (shows the last published version)</p>}
        </div>
        {editor && (
          <div className="row">
            {!isNew && <button className="btn btn-danger" onClick={remove}><Trash2 aria-hidden /> Delete</button>}
            <button className="btn" onClick={save} disabled={saving || (!dirty && !isNew)}>{saving ? "Saving" : "Save"}</button>
          </div>
        )}
      </div>
      {msg && <p className={Object.keys(errors).length ? "note" : "small soft"} role="status" style={{ marginBottom: "1rem" }}>{msg}</p>}
      {dirty && <p className="small soft" style={{ marginBottom: "1rem" }}>Unsaved changes.</p>}

      <fieldset disabled={!editor} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <div className="stack">
          <Section title="What it is">
            <div className="grid">
              <div className="form-grid">
                <label className="field">Name<input className="input" value={draft.name} onChange={(e) => set({ name: e.target.value, ...(isNew && !dirtySlug.current && { slug: slugify(e.target.value) }) })} {...bad("name")} /></label>
                <label className="field">Page address<span className="hint">/products/…/ Changing it breaks old links.</span>
                  <input className="input" value={draft.slug} onChange={(e) => ((dirtySlug.current = true), set({ slug: e.target.value }))} {...bad("slug")} /></label>
              </div>
              {err("name")}{err("slug")}
              <div className="form-grid">
                <label className="field">Category
                  <select className="input" value={draft.category} onChange={(e) => set({ category: e.target.value })}>{opts.categories.map((c) => <option key={c} value={c}>{words(c)}</option>)}</select></label>
                <label className="field">Line drawing
                  <select className="input" value={draft.drawing} onChange={(e) => set({ drawing: e.target.value })}>{opts.drawings.map((c) => <option key={c} value={c}>{words(c)}</option>)}</select></label>
                <label className="field">How it is sold
                  <select className="input" value={draft.purchase} onChange={(e) => set({ purchase: e.target.value as Product["purchase"] })}>
                    <option value="quote">Request a quote</option><option value="standard">Fixed price, add to cart</option></select></label>
                {draft.purchase === "standard" && (
                  <label className="field">Price<span className="hint">In the site's currency, with cents</span>
                    <input className="input tnum" inputMode="decimal" defaultValue={draft.priceMinor ? (draft.priceMinor / 100).toFixed(2) : ""}
                      onChange={(e) => set({ priceMinor: Math.round(Number(e.target.value.replace(",", ".")) * 100) || undefined })} {...bad("priceMinor")} /></label>
                )}
              </div>
              {err("priceMinor")}
              <label className="field">Summary<span className="hint">One or two sentences, shown on cards</span>
                <textarea className="input" rows={2} value={draft.summary} onChange={(e) => set({ summary: e.target.value })} {...bad("summary")} /></label>
              {err("summary")}
              <label className="field">Description
                <textarea className="input" rows={6} value={draft.description} onChange={(e) => set({ description: e.target.value })} {...bad("description")} /></label>
              {err("description")}
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="small" style={{ fontWeight: 550, marginBottom: "0.375rem" }}>Industries it suits</legend>
                <div className="row" style={{ gap: "0.5rem 1.25rem" }}>
                  {opts.industries.map((i) => (
                    <label key={i} className="check"><input type="checkbox" checked={draft.industries.includes(i)}
                      onChange={(e) => set({ industries: e.target.checked ? [...draft.industries, i] : draft.industries.filter((x) => x !== i) })} />{words(i)}</label>
                  ))}
                </div>
              </fieldset>
              <label className="check"><input type="checkbox" checked={draft.demo} onChange={(e) => set({ demo: e.target.checked })} />Sample data (the site marks it as an example until it is replaced)</label>
            </div>
          </Section>

          <Section title="Specifications" intro="Facts only, as the manufacturer states them. Leave out what is not confirmed."
            aside={editor && <button className="btn btn-ghost btn-small" onClick={() => set({ specs: [...draft.specs, { label: "", value: "" }] })} disabled={draft.specs.length >= 20}><Plus aria-hidden /> Add</button>}>
            {draft.specs.length === 0 ? <p className="small soft">No specifications yet.</p> : (
              <div className="grid" style={{ gap: "0.5rem" }}>
                {draft.specs.map((s, i) => (
                  <div key={i} className="row" style={{ flexWrap: "nowrap", alignItems: "start" }}>
                    <input className="input" aria-label={`Specification ${i + 1} name`} placeholder="e.g. Opening width" value={s.label} style={{ flex: "1 1 40%" }}
                      onChange={(e) => set({ specs: draft.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} {...bad(`specs.${i}.label`)} />
                    <input className="input" aria-label={`Specification ${i + 1} value`} placeholder="e.g. 800 to 3000 mm" value={s.value} style={{ flex: "1 1 60%" }}
                      onChange={(e) => set({ specs: draft.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} {...bad(`specs.${i}.value`)} />
                    <button className="btn btn-quiet" aria-label={`Remove specification ${i + 1}`} onClick={() => set({ specs: draft.specs.filter((_, j) => j !== i) })}><X aria-hidden /></button>
                  </div>
                ))}
              </div>
            )}
            {err("specs")}
          </Section>

          <Photos draft={draft} set={set} errors={errors} motions={opts.motions} saved={!isNew && !dirty} />
          <Turntable draft={draft} set={set} doorOpts={opts.door} saved={!isNew && !dirty} errors={errors} />
          {!isNew && <Renders slug={slug!} onDone={takeRendered} />}
        </div>
      </fieldset>
    </>
  );
}

const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

/* ------------------------------------------------------------------ photos */
function Photos({ draft, set, errors, motions, saved }: { draft: Product; set: (p: Partial<Product>) => void; errors: Record<string, string>; motions: Photo["motion"][]; saved: boolean }) {
  const [uploads, setUploads] = useState<{ name: string; share: number; error?: string }[]>([]);
  const [over, setOver] = useState(false);
  const photos = draft.photos ?? [];
  const latest = useRef(draft);
  latest.current = draft;

  const add = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      const tick = (share: number, error?: string) =>
        setUploads((u) => [...u.filter((x) => x.name !== file.name), { name: file.name, share, error }]);
      tick(0);
      try {
        const form = new FormData();
        if (draft.slug) form.append("product", draft.slug);
        form.append("file", file);
        const { id } = await upload<{ id: string }>("/api/media/photo", form, (s) => tick(s * 0.7));
        const a = await settle(id, (p) => tick(0.7 + p * 0.3));
        if (a.status === "failed") throw new Error(a.error ?? "The photo could not be processed.");
        const { progress: _p, ...meta } = a.meta as Photo & { progress?: number };
        set({ photos: [...(latest.current.photos ?? []), { ...meta, alt: "" }] });
        setUploads((u) => u.filter((x) => x.name !== file.name));
      } catch (e) {
        tick(0, e instanceof Error ? e.message : "Upload failed.");
      }
    }
  };
  const change = (i: number, patch: Partial<Photo>) => set({ photos: photos.map((p, j) => (j === i ? { ...p, ...patch } : p)) });

  return (
    <Section title="Photos" intro="Real photos of this product. The first one is used on cards. Click a photo to mark what it should move toward.">
      <div
        className={`drop ${over ? "is-over" : ""}`}
        onDragOver={(e) => (e.preventDefault(), setOver(true))} onDragLeave={() => setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), add(e.dataTransfer.files))}
      >
        <label className="btn btn-ghost" style={{ cursor: "pointer" }}>
          <ImagePlus aria-hidden /> Add photos
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/tiff,image/heic" multiple className="sr-only" onChange={(e) => e.target.files && add(e.target.files)} />
        </label>
        <p style={{ marginTop: "0.5rem" }}>or drop them here. JPEG, PNG, WebP, AVIF or TIFF, up to 30 MB, at least 400 × 300.</p>
      </div>
      {uploads.map((u) => (
        <div key={u.name} className="grid small" style={{ gap: "0.25rem", marginTop: "0.75rem" }}>
          <span>{u.name}</span>
          {u.error ? <span className="error">{u.error}</span> : <div className="progress"><i style={{ transform: `scaleX(${u.share})` }} /></div>}
        </div>
      ))}
      {errors.photos && <p className="error">{errors.photos}</p>}
      {photos.length > 0 && (
        <div className="thumbs" style={{ marginTop: "1rem" }}>
          {photos.map((p, i) => (
            <div key={p.asset} className="thumb">
              <div className="pic" onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const round = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
                change(i, { focal: { x: round((e.clientX - r.left) / r.width), y: round((e.clientY - r.top) / r.height) } });
              }}>
                {p.clip ? <video src={media(p.clip.mp4)} poster={media(p.clip.poster)} muted loop playsInline autoPlay /> : <img src={media(p.src)} alt="" width={p.width} height={p.height} style={{ objectPosition: `${p.focal.x * 100}% ${p.focal.y * 100}%` }} />}
                <span className="dot" style={{ left: `${p.focal.x * 100}%`, top: `${p.focal.y * 100}%` }} />
              </div>
              <div className="body">
                <label className="field">Description for screen readers
                  <input className="input" value={p.alt} placeholder="e.g. Bronze sliding door at a hotel entrance" onChange={(e) => change(i, { alt: e.target.value })}
                    aria-invalid={!!errors[`photos.${i}.alt`]} /></label>
                {errors[`photos.${i}.alt`] && <p className="error">{errors[`photos.${i}.alt`]}</p>}
                <label className="field">Movement on the page
                  <select className="input" value={p.motion} onChange={(e) => change(i, { motion: e.target.value as Photo["motion"] })}>
                    {motions.map((m) => <option key={m} value={m}>{MOTION_TEXT[m]}</option>)}</select></label>
                <div className="row">
                  {i > 0 && <button className="btn btn-quiet btn-small" onClick={() => set({ photos: [p, ...photos.filter((_, j) => j !== i)] })}>Make first</button>}
                  {p.clip && <button className="btn btn-quiet btn-small" onClick={() => change(i, { clip: undefined })}>Remove clip</button>}
                  <button className="btn btn-quiet btn-small" onClick={() => set({ photos: photos.filter((_, j) => j !== i) })}><Trash2 aria-hidden /> Remove</button>
                </div>
                <RenderButton kind="clip" slug={draft.slug} photo={p.asset} saved={saved} label={p.clip ? "Render clip again" : "Make photo clip"} icon={<Clapperboard aria-hidden />} />
              </div>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

/* ------------------------------------------------------------------ turntable: Blender door or own photos */
function Turntable({ draft, set, doorOpts, saved, errors }: { draft: Product; set: (p: Partial<Product>) => void; doorOpts: Options["door"]; saved: boolean; errors: Record<string, string> }) {
  const door = draft.door;
  const [frame, setFrame] = useState(0);
  const [up, setUp] = useState<{ share: number; error?: string } | null>(null);
  const d = (patch: Partial<Door>) => set({ door: { ...(door ?? DOOR), ...patch } });

  const uploadSpin = async (files: FileList) => {
    setUp({ share: 0 });
    try {
      const form = new FormData();
      if (draft.slug) form.append("product", draft.slug);
      Array.from(files).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).forEach((f) => form.append("file", f));
      const { id } = await upload<{ id: string }>("/api/media/spin", form, (s) => setUp({ share: s * 0.5 }));
      const a = await settle(id, (p) => setUp({ share: 0.5 + p * 0.5 }));
      if (a.status === "failed") throw new Error(a.error ?? "The photos could not be turned into a turntable.");
      const { progress: _p, files: _f, ...meta } = a.meta as { dir: string; count: number; edge: string; progress?: number; files?: number };
      set({ spin: { asset: id, ...meta } });
      setUp(null);
    } catch (e) {
      setUp({ share: 0, error: e instanceof Error ? e.message : "Upload failed." });
    }
  };

  return (
    <Section title="3D turntable" intro="Visitors drag it to turn the door. Either Blender builds the door from these settings, or you upload photos taken all around a real one.">
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="grid">
          <h3>Door built in Blender</h3>
          {!door ? (
            <button className="btn btn-ghost" style={{ justifySelf: "start" }} onClick={() => d({})}><Box aria-hidden /> Set up a 3D door</button>
          ) : (
            <>
              <div className="form-grid">
                <label className="field">Type<select className="input" value={door.type} onChange={(e) => d({ type: e.target.value })}>{doorOpts.types.map((t) => <option key={t} value={t}>{words(t)}</option>)}</select></label>
                <label className="field">{door.type === "revolving" ? "Drum diameter (mm)" : "Clear opening width (mm)"}
                  <input className="input tnum" type="number" min={800} max={8000} step={10} value={door.widthMm} onChange={(e) => d({ widthMm: Number(e.target.value) })} aria-invalid={!!errors["door.widthMm"]} /></label>
                <label className="field">Clear height (mm)<input className="input tnum" type="number" min={1800} max={6000} step={10} value={door.heightMm} onChange={(e) => d({ heightMm: Number(e.target.value) })} aria-invalid={!!errors["door.heightMm"]} /></label>
                <label className="field">Frame finish<select className="input" value={door.finish} onChange={(e) => d({ finish: e.target.value })}>{doorOpts.finishes.map((t) => <option key={t} value={t}>{words(t)}</option>)}</select></label>
                <label className="field">Glass<select className="input" value={door.glazing} onChange={(e) => d({ glazing: e.target.value })}>{doorOpts.glazing.map((t) => <option key={t} value={t}>{words(t)}</option>)}</select></label>
              </div>
              {["door.widthMm", "door.heightMm", "door.type", "door.finish", "door.glazing"].map((k) => errors[k] && <p key={k} className="error">{errors[k]}</p>)}
              <label className="check"><input type="checkbox" checked={door.marking} onChange={(e) => d({ marking: e.target.checked })} />Safety dots on the glass</label>
              <div className="row">
                <RenderButton kind="spin" slug={draft.slug} saved={saved} label={draft.film ? "Render again" : "Render 3D door"} icon={<Box aria-hidden />} />
                <button className="btn btn-quiet btn-small" onClick={() => set({ door: undefined })}>Remove 3D door settings</button>
              </div>
            </>
          )}
          <h3 style={{ marginTop: "1rem" }}>Or photos all around a real door</h3>
          <p className="small soft">36 to 72 photos from a fixed camera while the door turns (or you walk around it at the same distance), in order. 8 to 120 files.</p>
          <label className="btn btn-ghost" style={{ justifySelf: "start", cursor: "pointer" }}>
            <Upload aria-hidden /> Upload turntable photos
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/tiff" className="sr-only" onChange={(e) => e.target.files?.length && uploadSpin(e.target.files)} />
          </label>
          {up && (up.error ? <p className="error">{up.error}</p> : <div className="progress"><i style={{ transform: `scaleX(${up.share})` }} /></div>)}
        </div>

        <div className="grid">
          {draft.spin ? (
            <>
              <div style={{ aspectRatio: "5 / 4", background: "#141412", borderRadius: "var(--r-md)", overflow: "hidden" }}>
                <img src={media(`${draft.spin.dir}/d/${String(frame).padStart(3, "0")}.webp`)} alt={`Turntable frame ${frame + 1} of ${draft.spin.count}`} width={1400} height={1120} />
              </div>
              <label className="field">Turn<input type="range" min={0} max={draft.spin.count - 1} value={frame} onChange={(e) => setFrame(Number(e.target.value))} /></label>
              <div className="row">
                <span className="small soft">{draft.spin.count} frames</span>
                <button className="btn btn-quiet btn-small" onClick={() => set({ spin: undefined })}>Use the family turntable instead</button>
              </div>
            </>
          ) : <p className="small soft">No turntable of its own yet. The site shows its family's studio turntable.</p>}
          {draft.film && (
            <>
              <h3 style={{ marginTop: "0.5rem" }}>Blender film</h3>
              <video src={media(draft.film.mp4)} poster={media(draft.film.poster)} muted loop playsInline controls width={draft.film.width} height={draft.film.height} style={{ borderRadius: "var(--r-md)" }} />
              <button className="btn btn-quiet btn-small" style={{ justifySelf: "start" }} onClick={() => set({ film: undefined })}>Remove film</button>
            </>
          )}
        </div>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ renders */
function RenderButton({ kind, slug, photo, saved, label, icon }: { kind: "spin" | "clip"; slug: string; photo?: string; saved: boolean; label: string; icon: ReactNode }) {
  const [state, setState] = useState("");
  const go = async () => {
    setState("");
    try {
      await post("/api/renders", { kind, product: slug, ...(photo && { photo }) });
      setState("Queued. Progress shows under Renders below.");
      window.dispatchEvent(new Event("gaap:renders"));
    } catch (e) {
      setState(e instanceof Error ? e.message : "Not queued.");
    }
  };
  return (
    <div className="grid" style={{ gap: "0.25rem" }}>
      <button className="btn btn-ghost btn-small" style={{ justifySelf: "start" }} onClick={go} disabled={!saved} title={saved ? undefined : "Save first"}>{icon} {label}</button>
      {!saved && <span className="small soft">Save the product first.</span>}
      {state && <span className="small soft" role="status">{state}</span>}
    </div>
  );
}

function Renders({ slug, onDone }: { slug: string; onDone: () => void }) {
  const { data, reload } = useData<{ agentsOnline: number; jobs: RenderJob[] }>(`/api/renders?product=${encodeURIComponent(slug)}`);
  const active = data?.jobs.some((j) => j.status === "queued" || j.status === "rendering");
  const before = useRef<Record<number, string>>({});
  useEffect(() => {
    const kick = () => reload();
    window.addEventListener("gaap:renders", kick);
    return () => window.removeEventListener("gaap:renders", kick);
  }, [reload]);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(reload, 4000);
    return () => clearInterval(t);
  }, [active, reload]);
  useEffect(() => {
    if (!data) return;
    const finished = data.jobs.some((j) => j.status === "done" && before.current[j.id] && before.current[j.id] !== "done");
    before.current = Object.fromEntries(data.jobs.map((j) => [j.id, j.status]));
    if (finished) onDone();
  }, [data, onDone]);
  if (!data || !data.jobs.length) return null;
  return (
    <Section title="Renders" intro={data.agentsOnline ? `${data.agentsOnline} render PC online.` : "No render PC is online. Jobs wait until one starts (see Render agents)."}>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Job</th><th>Status</th><th>Queued</th><th>By</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {data.jobs.map((j) => (
              <tr key={j.id}>
                <td>{j.kind === "spin" ? "3D door" : "Photo clip"}</td>
                <td style={{ minWidth: "10rem" }}>
                  {j.status === "rendering" ? (
                    <div className="grid" style={{ gap: "0.25rem" }}>
                      <span className="small tnum">Rendering {j.progress}%{j.agent && ` on ${j.agent.name}`}</span>
                      <div className="progress"><i style={{ transform: `scaleX(${j.progress / 100})` }} /></div>
                    </div>
                  ) : <span className={`badge ${j.status === "done" ? "ok" : j.status === "failed" ? "bad" : ""}`}>{words(j.status)}</span>}
                  {j.error && <p className="error" style={{ marginTop: "0.25rem" }}>{j.error.split("\n")[0]}</p>}
                </td>
                <td className="small soft">{when(j.createdAt)}</td>
                <td className="small">{j.createdBy?.name}</td>
                <td>{(j.status === "queued" || j.status === "rendering") && (
                  <button className="btn btn-quiet btn-small" onClick={() => post(`/api/renders/${j.id}/cancel`).then(reload, reload)}>Cancel</button>
                )}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
