import type { Product } from "../types";

/**
 * DEMO CATALOGUE. Every entry has demo: true.
 * Names, specifications and prices are sample data so the shop can be built and
 * tested. They are NOT real offers and must be replaced with the company's real
 * catalogue before launch. Specs are written as typical configurable ranges, not
 * certified values.
 */
export const products: Product[] = [
  // Sliding
  {
    slug: "bi-parting-sliding-door",
    name: "Bi-parting Sliding Door",
    category: "sliding",
    purchase: "quote",
    summary: "Two glass leaves that part from the centre. The standard shop and office entrance.",
    description: "A bi-parting sliding entrance with framed or frameless glass leaves, fixed sidelights and a concealed operator in the header. Configured to the opening, traffic and finish.",
    drawing: "sliding",
    specs: [
      { label: "Leaves", value: "2 sliding, 2 fixed sidelights" },
      { label: "Clear opening", value: "Configured per site" },
      { label: "Glazing", value: "Laminated safety glass" },
      { label: "Profiles", value: "Aluminium, anodised or powder-coated" },
      { label: "Activation", value: "Radar / presence sensor, key switch" },
    ],
    industries: ["retail", "offices", "hospitality"],
    demo: true,
  },
  {
    slug: "single-leaf-sliding-door",
    name: "Single-leaf Sliding Door",
    category: "sliding",
    purchase: "quote",
    summary: "One leaf sliding to one side, for openings next to a wall or column.",
    description: "A single sliding leaf for asymmetric openings. Uses the same operator family as the bi-parting door so service and spares are shared.",
    drawing: "sliding",
    specs: [
      { label: "Leaves", value: "1 sliding, 1 fixed" },
      { label: "Clear opening", value: "Configured per site" },
      { label: "Glazing", value: "Laminated safety glass" },
      { label: "Activation", value: "Radar / presence sensor" },
    ],
    industries: ["offices", "healthcare"],
    demo: true,
  },
  // Telescopic
  {
    slug: "telescopic-bi-parting-door",
    name: "Telescopic Bi-parting Door",
    category: "telescopic",
    purchase: "quote",
    summary: "Four sliding leaves stacking two per side for the widest clear opening.",
    description: "Telescopic leaves travel at different speeds and stack behind each other, so a wide opening needs less wall space. Typical in malls, airports and large retail.",
    drawing: "telescopic",
    specs: [
      { label: "Leaves", value: "4 sliding (2 per side)" },
      { label: "Clear opening", value: "Wide openings, configured per site" },
      { label: "Glazing", value: "Laminated safety glass" },
      { label: "Activation", value: "Radar / presence sensor" },
    ],
    industries: ["malls", "transport", "retail"],
    demo: true,
  },
  // Hermetic
  {
    slug: "hermetic-sliding-door",
    name: "Hermetic Sliding Door",
    category: "hermetic",
    purchase: "quote",
    summary: "A sliding leaf that presses onto its seals when closed, for controlled rooms.",
    description: "The leaf moves out and then down onto a perimeter seal to close airtight. Smooth, cleanable surfaces and touch-free activation for operating theatres and labs.",
    drawing: "hermetic",
    specs: [
      { label: "Leaves", value: "1 sliding, sealing" },
      { label: "Surfaces", value: "Stainless steel or HPL" },
      { label: "Vision panel", value: "Optional" },
      { label: "Activation", value: "Touch-free sensor, foot switch" },
    ],
    industries: ["healthcare"],
    demo: true,
  },
  // Swing
  {
    slug: "swing-door-operator-set",
    name: "Automatic Swing Door",
    category: "swing",
    purchase: "quote",
    summary: "A powered swing leaf for accessible routes, corridors and offices.",
    description: "A swing door driven by a surface-mounted or concealed operator, with low-energy mode for accessible passage and push-and-go for manual use.",
    drawing: "swing",
    specs: [
      { label: "Leaves", value: "Single or double" },
      { label: "Modes", value: "Automatic, low-energy, push-and-go" },
      { label: "Activation", value: "Push plate, sensor, access control" },
    ],
    industries: ["offices", "healthcare", "hospitality"],
    demo: true,
  },
  // Revolving
  {
    slug: "three-wing-revolving-door",
    name: "Three-wing Revolving Door",
    category: "revolving",
    purchase: "quote",
    summary: "A permanent seal between inside and outside, with steady capacity.",
    description: "A three-wing revolving door with glass canopy and drum walls, manual or automatic rotation, and safety sensing on the wing edges.",
    drawing: "revolving",
    specs: [
      { label: "Wings", value: "3" },
      { label: "Drive", value: "Manual with positioning, or automatic" },
      { label: "Drum", value: "Curved laminated glass" },
    ],
    industries: ["hospitality", "malls", "offices"],
    demo: true,
  },
  // Industrial
  {
    slug: "high-speed-roll-door",
    name: "High-speed Roll Door",
    category: "industrial",
    purchase: "quote",
    summary: "A fast-acting fabric door for logistics bays and production lines.",
    description: "A flexible curtain that opens and closes quickly to protect climate zones and keep traffic flowing, with light curtain and induction-loop activation.",
    drawing: "industrial",
    specs: [
      { label: "Curtain", value: "Reinforced PVC with vision strip" },
      { label: "Safety", value: "Light curtain in the frame" },
      { label: "Activation", value: "Radar, loop, pull cord" },
    ],
    industries: ["industrial"],
    demo: true,
  },
  // Operators (standard, priced)
  {
    slug: "sliding-door-operator",
    name: "Sliding Door Operator",
    category: "operators",
    purchase: "standard",
    priceMinor: 189000,
    summary: "Drive unit for one or two sliding leaves: motor, gearbox, belt and controller.",
    description: "A complete header-mounted operator kit for retrofit or new sliding doors. Supplied with carriages, belt, controller and program selector port.",
    drawing: "operator",
    specs: [
      { label: "Leaves", value: "1 or 2" },
      { label: "Includes", value: "Motor, gearbox, belt, carriages, controller" },
      { label: "Installation", value: "By a qualified technician" },
    ],
    industries: ["retail", "offices", "malls"],
    demo: true,
  },
  {
    slug: "swing-door-operator",
    name: "Swing Door Operator",
    category: "operators",
    purchase: "standard",
    priceMinor: 112000,
    summary: "Surface-mounted drive for one swing leaf, with push-and-go.",
    description: "An electromechanical swing operator with arm set, for automatic or low-energy operation.",
    drawing: "operator",
    specs: [
      { label: "Leaves", value: "1" },
      { label: "Modes", value: "Automatic, low-energy, push-and-go" },
      { label: "Installation", value: "By a qualified technician" },
    ],
    industries: ["offices", "healthcare"],
    demo: true,
  },
  // Access & sensors (standard, priced)
  {
    slug: "radar-motion-sensor",
    name: "Radar Motion Sensor",
    category: "access-sensors",
    purchase: "standard",
    priceMinor: 32000,
    summary: "Detects approaching movement and opens the door in time.",
    description: "A microwave motion sensor mounted above the door. Adjustable field size and direction detection to ignore cross traffic.",
    drawing: "sensor",
    specs: [
      { label: "Type", value: "Microwave radar" },
      { label: "Mounting", value: "Header or ceiling" },
      { label: "Adjustment", value: "Field size, angle, direction" },
    ],
    industries: ["retail", "malls", "transport"],
    demo: true,
  },
  {
    slug: "presence-safety-sensor",
    name: "Presence Safety Sensor",
    category: "access-sensors",
    purchase: "standard",
    priceMinor: 41000,
    summary: "Keeps the door open while someone stands in the threshold.",
    description: "An active infrared presence sensor that watches the threshold and stops the leaves closing on a person or object.",
    drawing: "sensor",
    specs: [
      { label: "Type", value: "Active infrared presence" },
      { label: "Function", value: "Safety on closing" },
    ],
    industries: ["retail", "healthcare", "transport"],
    demo: true,
  },
  {
    slug: "safety-light-beam",
    name: "Safety Light Beam",
    category: "access-sensors",
    purchase: "standard",
    priceMinor: 9500,
    summary: "A through-beam pair across the opening, as an extra safety layer.",
    description: "An infrared transmitter and receiver mounted in the frame. Interrupting the beam stops closing.",
    drawing: "beam",
    specs: [
      { label: "Type", value: "Infrared through-beam" },
      { label: "Mounting", value: "Frame or posts" },
    ],
    industries: ["industrial", "retail"],
    demo: true,
  },
  {
    slug: "key-switch",
    name: "Key Switch",
    category: "access-sensors",
    purchase: "standard",
    priceMinor: 6500,
    summary: "Opens or locks the door with a key from outside.",
    description: "A surface or flush-mounted key switch for opening, locking and night mode.",
    drawing: "keyswitch",
    specs: [
      { label: "Functions", value: "Open, lock, night mode" },
      { label: "Mounting", value: "Surface or flush" },
    ],
    industries: ["offices", "retail"],
    demo: true,
  },
  {
    slug: "program-selector",
    name: "Program Selector",
    category: "access-sensors",
    purchase: "standard",
    priceMinor: 14500,
    summary: "Sets the door mode: automatic, open, closed, exit only, reduced width.",
    description: "A wall-mounted selector for daily operating modes, with optional code lock.",
    drawing: "selector",
    specs: [
      { label: "Modes", value: "Automatic, open, closed, exit only, partial" },
      { label: "Lock", value: "Optional code or key" },
    ],
    industries: ["retail", "malls", "offices"],
    demo: true,
  },
];

export const productBySlug = Object.fromEntries(products.map((p) => [p.slug, p])) as Record<string, Product>;
export const isDemoCatalogue = products.some((p) => p.demo);
