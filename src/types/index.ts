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

export interface Spec {
  label: string;
  value: string;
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
  /** Optional real photographs. The studio render is used when none exist. */
  photos?: { src: string; alt: string }[];
  specs: Spec[];
  industries: IndustryId[];
  /** Sample data for layout. Must be replaced before launch. */
  demo: boolean;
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
}
