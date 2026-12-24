// What a product may contain. The site's Product type (src/types/index.ts) must accept everything this accepts.

export const CATEGORIES = ["sliding", "telescopic", "hermetic", "swing", "revolving", "industrial", "operators", "access-sensors"] as const;
export const DRAWINGS = ["sliding", "telescopic", "hermetic", "swing", "revolving", "industrial", "operator", "sensor", "keyswitch", "selector", "beam"] as const;
export const INDUSTRIES = ["retail", "malls", "healthcare", "hospitality", "transport", "offices", "industrial"] as const;
export const MOTIONS = ["push-in", "drift", "reveal", "still"] as const;

/** The parametric 3D door Blender builds and renders (render/door.py reads exactly these). */
export const DOOR_TYPES = ["sliding", "telescopic", "hermetic", "swing", "revolving", "industrial"] as const;
export const FRAME_FINISHES = ["natural-anodised", "bronze-anodised", "black-powder", "white-powder", "stainless"] as const;
export const GLAZING = ["clear", "low-iron", "frosted", "tinted"] as const;
export type Door = {
  type: (typeof DOOR_TYPES)[number];
  widthMm: number;
  heightMm: number;
  finish: (typeof FRAME_FINISHES)[number];
  glazing: (typeof GLAZING)[number];
  /** Dotted safety marking on the glass. */
  marking: boolean;
};

/** A video made by Blender. Both formats, so every browser plays one. */
export type Video = { asset: string; mp4: string; webm: string; poster: string; width: number; height: number; seconds: number };

export type Photo = {
  asset: string;
  src: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  /** Where the subject is, 0..1 from the top left. The motion moves toward it. */
  focal: { x: number; y: number };
  motion: (typeof MOTIONS)[number];
  /** The photo with its camera move rendered by Blender, when one was made. */
  clip?: Video;
  /** The alt text in French; without it the French site uses `alt`. */
  altFr?: string;
};
export type Spin = { asset: string; dir: string; count: number; edge: string };

export type Product = {
  slug: string;
  name: string;
  category: (typeof CATEGORIES)[number];
  purchase: "standard" | "quote";
  priceMinor?: number;
  summary: string;
  description: string;
  drawing: (typeof DRAWINGS)[number];
  specs: { label: string; value: string; labelFr?: string; valueFr?: string }[];
  industries: (typeof INDUSTRIES)[number][];
  photos?: Photo[];
  /** Drag-to-spin frames: from turntable photos, or rendered by Blender from `door`. */
  spin?: Spin;
  /** The 3D door Blender renders. */
  door?: Door;
  /** Blender's looping film of the door turning and opening, played on its own. */
  film?: Video;
  demo: boolean;
  /** French text. Optional: the French site falls back to the English field. */
  nameFr?: string;
  summaryFr?: string;
  descriptionFr?: string;
};

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MEDIA_PATH = /^media\/u\/[0-9a-f-]{36}\/[a-z0-9/._-]+$/;

type Errors = Record<string, string>;

function text(e: Errors, field: string, v: unknown, min: number, max: number): string {
  if (typeof v !== "string") { e[field] = "Required."; return ""; }
  // Runs of spaces and line breaks become one space; the no-break spaces French typography uses stay.
  const s = v.trim().replace(/[^\S\u00a0\u202f]+/g, " ");
  if (s.length < min) e[field] = min === 1 ? "Required." : `At least ${min} characters.`;
  else if (s.length > max) e[field] = `At most ${max} characters.`;
  return s;
}

/** An optional text: absent or blank gives undefined, otherwise it is checked like text(). */
function optText(e: Errors, field: string, v: unknown, min: number, max: number): string | undefined {
  if (v === undefined || v === null || (typeof v === "string" && !v.trim())) return undefined;
  return text(e, field, v, min, max);
}

function video(v: unknown): Video | null {
  const r = (v ?? {}) as Record<string, unknown>;
  const ok = typeof r.asset === "string" && [r.mp4, r.webm, r.poster].every((x) => typeof x === "string" && MEDIA_PATH.test(x))
    && Number.isInteger(r.width) && Number.isInteger(r.height) && typeof r.seconds === "number" && r.seconds > 0 && r.seconds < 120;
  return ok ? { asset: r.asset as string, mp4: r.mp4 as string, webm: r.webm as string, poster: r.poster as string, width: r.width as number, height: r.height as number, seconds: r.seconds as number } : null;
}

function door(e: Errors, v: unknown): Door | undefined {
  if (v === undefined || v === null) return undefined;
  const r = v as Record<string, unknown>;
  const type = DOOR_TYPES.find((t) => t === r.type);
  const finish = FRAME_FINISHES.find((t) => t === r.finish);
  const glazing = GLAZING.find((t) => t === r.glazing);
  const w = Number(r.widthMm), h = Number(r.heightMm);
  if (!type) e["door.type"] = "Choose the door type.";
  if (!finish) e["door.finish"] = "Choose the frame finish.";
  if (!glazing) e["door.glazing"] = "Choose the glass.";
  if (!Number.isInteger(w) || w < 800 || w > 8000) e["door.widthMm"] = "Between 800 and 8000 mm.";
  if (!Number.isInteger(h) || h < 1800 || h > 6000) e["door.heightMm"] = "Between 1800 and 6000 mm.";
  return type && finish && glazing ? { type, widthMm: w, heightMm: h, finish, glazing, marking: r.marking !== false } : undefined;
}

/** Returns a clean product, or the problems by field. Unknown fields are dropped. */
export function validateProduct(input: unknown): { product: Product } | { errors: Errors } {
  const e: Errors = {};
  const i = (input ?? {}) as Record<string, unknown>;
  const slug = typeof i.slug === "string" ? i.slug.trim() : "";
  if (!SLUG.test(slug) || slug.length > 80) e.slug = "Lowercase letters, digits and single hyphens, e.g. bi-parting-door.";
  const name = text(e, "name", i.name, 2, 80);
  const summary = text(e, "summary", i.summary, 10, 200);
  const description = text(e, "description", i.description, 10, 1200);
  const nameFr = optText(e, "nameFr", i.nameFr, 2, 80);
  const summaryFr = optText(e, "summaryFr", i.summaryFr, 10, 200);
  const descriptionFr = optText(e, "descriptionFr", i.descriptionFr, 10, 1200);
  const category = CATEGORIES.find((c) => c === i.category);
  if (!category) e.category = "Choose a category.";
  const drawing = DRAWINGS.find((d) => d === i.drawing);
  if (!drawing) e.drawing = "Choose a drawing.";
  const purchase = i.purchase === "standard" || i.purchase === "quote" ? i.purchase : (e.purchase = "Choose how it is sold.", "quote");
  let priceMinor: number | undefined;
  if (purchase === "standard") {
    if (!Number.isInteger(i.priceMinor) || (i.priceMinor as number) < 1 || (i.priceMinor as number) > 100_000_000) e.priceMinor = "Enter the price.";
    else priceMinor = i.priceMinor as number;
  }
  const specs: Product["specs"] = [];
  if (!Array.isArray(i.specs) || i.specs.length > 20) e.specs = "Up to 20 specifications.";
  else
    i.specs.forEach((s, n) => {
      const r = (s ?? {}) as Record<string, unknown>;
      const label = text(e, `specs.${n}.label`, r.label, 1, 40);
      const value = text(e, `specs.${n}.value`, r.value, 1, 120);
      const labelFr = optText(e, `specs.${n}.labelFr`, r.labelFr, 1, 40);
      const valueFr = optText(e, `specs.${n}.valueFr`, r.valueFr, 1, 120);
      specs.push({ label, value, ...(labelFr && { labelFr }), ...(valueFr && { valueFr }) });
    });
  const industries = Array.isArray(i.industries) ? [...new Set(i.industries.filter((x): x is Product["industries"][number] => INDUSTRIES.includes(x as never)))] : [];
  const photos: Photo[] = [];
  if (i.photos !== undefined) {
    if (!Array.isArray(i.photos) || i.photos.length > 12) e.photos = "Up to 12 photos.";
    else
      i.photos.forEach((p, n) => {
        const r = (p ?? {}) as Record<string, unknown>;
        const f = (r.focal ?? {}) as Record<string, unknown>;
        const ok = typeof r.asset === "string" && typeof r.src === "string" && MEDIA_PATH.test(r.src) && typeof r.srcSet === "string"
          && Number.isInteger(r.width) && Number.isInteger(r.height)
          && typeof f.x === "number" && typeof f.y === "number" && f.x >= 0 && f.x <= 1 && f.y >= 0 && f.y <= 1;
        if (!ok) { e[`photos.${n}`] = "This photo is not a processed upload."; return; }
        const alt = text(e, `photos.${n}.alt`, r.alt, 3, 160);
        const altFr = optText(e, `photos.${n}.altFr`, r.altFr, 3, 160);
        const motion = MOTIONS.find((m) => m === r.motion) ?? "push-in";
        const clip = r.clip ? video(r.clip) : null;
        if (r.clip && !clip) e[`photos.${n}.clip`] = "This clip is not a finished render.";
        photos.push({ asset: r.asset as string, src: r.src as string, srcSet: r.srcSet as string, width: r.width as number, height: r.height as number, alt, focal: { x: f.x as number, y: f.y as number }, motion, ...(clip && { clip }), ...(altFr && { altFr }) });
      });
  }
  let spin: Spin | undefined;
  if (i.spin !== undefined && i.spin !== null) {
    const r = i.spin as Record<string, unknown>;
    if (typeof r.asset !== "string" || typeof r.dir !== "string" || !MEDIA_PATH.test(`${r.dir}/x`) || !Number.isInteger(r.count) || (r.count as number) < 8 || typeof r.edge !== "string")
      e.spin = "This spin is not a processed upload.";
    else spin = { asset: r.asset, dir: r.dir, count: r.count as number, edge: r.edge };
  }
  const d = door(e, i.door);
  const film = i.film ? video(i.film) : null;
  if (i.film && !film) e.film = "This film is not a finished render.";
  if (Object.keys(e).length) return { errors: e };
  return {
    product: {
      slug, name, category: category!, purchase, ...(priceMinor !== undefined && { priceMinor }), summary, description, drawing: drawing!, specs, industries,
      ...(photos.length && { photos }), ...(spin && { spin }), ...(d && { door: d }), ...(film && { film }), demo: i.demo === true,
      ...(nameFr && { nameFr }), ...(summaryFr && { summaryFr }), ...(descriptionFr && { descriptionFr }),
    },
  };
}
