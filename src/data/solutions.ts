import type { CategoryId } from "../types";

/** Solutions by need. General engineering statements, no performance claims. */
export const needs: { id: string; title: string; body: string; families: CategoryId[]; picture: string }[] = [
  { id: "accessibility", title: "Accessible entrances", body: "Touch-free opening, low-energy swing modes and clear widths so every visitor, with a wheelchair, pram or trolley, passes without effort.", families: ["sliding", "swing", "access-sensors"], picture: "swing-door-operator-set" },
  { id: "energy", title: "Energy-conscious entrances", body: "Opening only as wide and as long as traffic needs, and sealing tightly when closed, to keep conditioned air inside.", families: ["revolving", "telescopic", "operators"], picture: "three-wing-revolving-door" },
  { id: "hygiene", title: "Hygienic and controlled rooms", body: "Airtight sealing doors with cleanable surfaces and touchless activation for theatres, labs and clean rooms.", families: ["hermetic", "access-sensors"], picture: "hermetic-sliding-door" },
  { id: "security", title: "Security and access control", body: "Doors that open for the right people at the right time, integrated with badge readers, key switches and building systems.", families: ["access-sensors", "sliding", "swing"], picture: "key-switch" },
  { id: "traffic", title: "High-traffic entrances", body: "Wide clear openings and robust operators for malls, stations and airports where the door must never be the bottleneck.", families: ["telescopic", "sliding", "revolving"], picture: "telescopic-bi-parting-door" },
  { id: "retrofit", title: "Retrofit and modernisation", body: "New operators, sensors and controls for existing doors, so an entrance can be upgraded without replacing the whole system.", families: ["operators", "access-sensors"], picture: "sliding-door-operator" },
];
