export type DrawingKind =
  | "sliding"
  | "telescopic"
  | "hermetic"
  | "swing"
  | "revolving"
  | "industrial"
  | "operator"
  | "sensor"
  | "keyswitch"
  | "selector"
  | "beam";

export type DrawingView = "elevation" | "plan" | "detail";

export type CategoryId =
  | "sliding"
  | "telescopic"
  | "hermetic"
  | "swing"
  | "revolving"
  | "industrial"
  | "operators"
  | "access-sensors";

export interface Category {
  id: CategoryId;
  name: string;
  short: string;
  drawing: DrawingKind;
}

/** standard: fixed price, add to cart. quote: configured system, request a quote. */
export type PurchaseMode = "standard" | "quote";

/** A video rendered by Blender, in two formats so every browser plays one. Paths are relative to the site root. */
export interface Video {
  asset: string;
  mp4: string;
  webm: string;
  poster: string;
  width: number;
  height: number;
  seconds: number;
}

/** How a photo moves on the page: toward its focal point, across it, out from it, or not at all. */
export type PhotoMotion = "push-in" | "drift" | "reveal" | "still";

export interface Photo {
  /** Default size (path relative to the site root). */
  src: string;
  alt: string;
  srcSet?: string;
  width?: number;
  height?: number;
  /** Where the subject is, 0..1 from the top left. */
  focal?: { x: number; y: number };
  motion?: PhotoMotion;
  /** Camera-move clip rendered from this photo. */
  clip?: Video;
  /** The alt text in French. Without it, the French site uses `alt`. */
  altFr?: string;
}

export interface Spin {
  asset: string;
  /** Holds d/000.webp... (desktop) and m/000.webp... (phone). */
  dir: string;
  count: number;
  edge: string;
}

export interface DoorModel {
  type: "sliding" | "telescopic" | "hermetic" | "swing" | "revolving" | "industrial";
  widthMm: number;
  heightMm: number;
  finish: string;
  glazing: string;
  marking: boolean;
}

export interface Spec {
  label: string;
  value: string;
  /** French; without them, the French site uses label and value. */
  labelFr?: string;
  valueFr?: string;
}

export interface Product {
  slug: string;
  name: string;
  category: CategoryId;
  purchase: PurchaseMode;
  /** Price in minor units (cents). Only for standard products. */
  priceMinor?: number;
  summary: string;
  description: string;
  drawing: DrawingKind;
  /** Real photographs, uploaded in the dashboard. The studio render is used when none exist. */
  photos?: Photo[];
  /** Turntable frames rendered in Blender from `door`. Without one, the family's studio turntable is used. */
  spin?: Spin;
  /** The 3D door settings the turntable was rendered from. */
  door?: DoorModel;
  /** Blender film: one full turn while the door opens and closes. Loops. */
  film?: Video;
  specs: Spec[];
  industries: IndustryId[];
  /** Sample data for layout. Must be replaced before launch. */
  demo: boolean;
  /** French text, from the dashboard. Missing ones fall back to the English field. */
  nameFr?: string;
  summaryFr?: string;
  descriptionFr?: string;
}

export type IndustryId =
  | "retail"
  | "malls"
  | "healthcare"
  | "hospitality"
  | "transport"
  | "offices"
  | "industrial";

export interface Industry {
  id: IndustryId;
  /** Path prefix of the illustrative picture (-800.webp, -1600.webp). Not a company installation. */
  image: string;
  name: string;
  need: string;
  detail: string;
  recommended: CategoryId[];
}

export interface Project {
  slug: string;
  name: string;
  installation: string;
  industry: IndustryId;
  description: string;
  photo: { src: string; alt: string };
}

export interface CartLine {
  slug: string;
  qty: number;
}

export interface QuoteRequest {
  id: string;
  createdAt: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  location: string;
  category: string;
  requirements: string;
  message: string;
  items: CartLine[];
  /** The server's reference, when the request reached GAAP. */
  ref?: string;
}
