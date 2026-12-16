import { asset } from "../lib/asset";
import type { Industry } from "../types";

/** Sectors from the client brief (to-do.md §4D). Needs are general, not claims. */
export const industries: Industry[] = [
  { id: "retail", image: asset("media/industries/retail"), name: "Retail and supermarkets", need: "Constant footfall, trolleys, and an entrance that stays warm in winter.", detail: "Wide bi-parting sliding doors with presence sensing at trolley height and energy-saving night modes.", recommended: ["sliding", "telescopic", "access-sensors"] },
  { id: "malls", image: asset("media/industries/malls"), name: "Shopping malls", need: "Large openings that read as architecture, open all day.", detail: "Telescopic and revolving entrances that keep a clear, generous opening and a draught seal.", recommended: ["telescopic", "revolving", "sliding"] },
  { id: "healthcare", image: asset("media/industries/healthcare"), name: "Healthcare and hospitals", need: "Hygiene, airtightness and touch-free passage for beds and wheelchairs.", detail: "Hermetic doors for controlled rooms, swing and sliding doors with touchless activation for wards and corridors.", recommended: ["hermetic", "swing", "access-sensors"] },
  { id: "hospitality", image: asset("media/industries/hospitality"), name: "Hotels and hospitality", need: "A first impression, a quiet lobby, and a seal against the weather.", detail: "Revolving and glass sliding entrances detailed to the facade, with discreet operators.", recommended: ["revolving", "sliding", "operators"] },
  { id: "transport", image: asset("media/industries/transport"), name: "Airports and transportation", need: "Volume, luggage, and a door that never becomes a bottleneck.", detail: "High-cycle telescopic sliding doors with redundant safety sensing and remote monitoring options.", recommended: ["telescopic", "sliding", "access-sensors"] },
  { id: "offices", image: asset("media/industries/offices"), name: "Corporate offices", need: "Controlled access that still feels welcoming.", detail: "Sliding and swing doors integrated with badge readers, key switches and building management.", recommended: ["swing", "sliding", "access-sensors"] },
  { id: "industrial", image: asset("media/industries/industrial"), name: "Industrial facilities", need: "Speed, insulation and safety around vehicles and people.", detail: "Fast-acting industrial doors with light curtains and induction-loop activation.", recommended: ["industrial", "operators", "access-sensors"] },
];

export const industryById = Object.fromEntries(industries.map((i) => [i.id, i])) as Record<Industry["id"], Industry>;
