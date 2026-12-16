import type { Category } from "../types";

/** Product families from the client brief (to-do.md §4C). */
export const categories: Category[] = [
  { id: "sliding", name: "Automatic Sliding Doors", short: "Bi-parting and single-leaf glass entrances for steady, heavy footfall.", drawing: "sliding" },
  { id: "telescopic", name: "Telescopic Sliding Doors", short: "Two leaves per side for a wide clear opening where the wall space is narrow.", drawing: "telescopic" },
  { id: "hermetic", name: "Hermetic Doors", short: "Airtight sealing doors for operating theatres, labs and clean rooms.", drawing: "hermetic" },
  { id: "swing", name: "Swing Automatic Doors", short: "Powered swing leaves for corridors, offices and accessible routes.", drawing: "swing" },
  { id: "revolving", name: "Revolving Doors", short: "A constant seal between inside and outside, with high capacity.", drawing: "revolving" },
  { id: "industrial", name: "Industrial Automatic Doors", short: "Fast-acting doors for logistics bays, production and cold stores.", drawing: "industrial" },
  { id: "operators", name: "Automatic Door Operators", short: "The drive units that move the leaves: motor, gearbox, belt and control.", drawing: "operator" },
  { id: "access-sensors", name: "Access Control & Sensors", short: "Motion and presence sensors, safety beams, key switches and selectors.", drawing: "sensor" },
];

export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c])) as Record<Category["id"], Category>;
