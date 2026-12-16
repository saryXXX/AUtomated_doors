import type { Project } from "../types";

/**
 * Real installations only. The "Featured project installations" section stays
 * hidden while this list is empty: sample case studies would be invented
 * business information.
 *
 * Example entry shape:
 * { slug: "city-centre-mall", name: "…", installation: "Telescopic sliding doors",
 *   industry: "malls", description: "…", photo: { src: "/media/projects/….webp", alt: "…" } }
 */
export const projects: Project[] = [];
