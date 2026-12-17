// The street behind the navigation: six entrances in the order of the six links. t runs 0 to 1 along it.
import * as THREE from "three/webgpu";
import { box, cyl, scan, phys, glow, glass, model, hdri, metals, leaf } from "./kit.js";
import { B } from "./spin.js";
import { driveUnit, radar } from "./operator.js";

const P = 7.6, clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => x * x * (3 - 2 * x), warm = 0xffcf9f;

export async function build() {
  const scene = new THREE.Scene(), env = await hdri("modern_evening_street"); scene.environment = env; scene.background = env; scene.environmentIntensity = 0.55; scene.environmentRotation.y = scene.backgroundRotation.y = 1.9;
  const M = metals(); M.bronze = phys({ color: 0x8d775d, metalness: 1, roughness: 0.34 });
  const [lime, slate, oak, conc, sand, paving, floor, wool] = await Promise.all([
    scan("marble_01", { m: 3.2, filter: "saturate(.5) brightness(1.04) sepia(.08)", rough: 1.1 }),
    scan("marble_01", { m: 2.6, filter: "saturate(.25) brightness(.52) contrast(1.1)", rough: 0.8 }),
    scan("oak_veneer_01", { m: 1.6, filter: "saturate(.82) brightness(.9)", rough: 0.9 }),
    scan("brushed_concrete", { m: 3.4, filter: "saturate(.4) brightness(1.15) contrast(1.05)", noRough: true, rough: 0.75, normal: 0.5 }),
    scan("marble_01", { m: 2.8, filter: "saturate(.7) brightness(.82) sepia(.3)", rough: 1 }),
    scan("granite_tile_03", { m: 2.4, filter: "saturate(.25) brightness(.62) contrast(.75) sepia(.12)", noRough: true, rough: 0.17, normal: 0.3 }),
    scan("brushed_concrete", { m: 4.5, filter: "saturate(.45) brightness(1.6) contrast(.8)", noRough: true, rough: 0.16, normal: 0.06 }),
    scan("poly_wool_herringbone", { m: 0.7, filter: "sepia(.35) brightness(1.2)", rough: 1 }),
  ]);
  const plaster = phys({ color: 0xded8cd, roughness: 0.9 }), white = phys({ color: 0xe9ebe8, roughness: 0.8 }), dark = phys({ color: 0x1b1c1b, roughness: 0.8 }), card = phys({ color: 0xa98359, roughness: 0.95 }), sage = phys({ color: 0x7f9479, roughness: 0.7 });
  box(scene, paving, P * 12, 0.2, 14, P * 2.5, -0.1, 7);

  const doors = [];
  /** One building: facade with an opening, a lit room behind it, and a working entrance. */
  const bay = (i, { w, h, face, wall = plaster, light = warm, power = 26, kind, depth = 5.2, ground = floor, band }) => {
    const g = new THREE.Group(); g.position.x = i * P; scene.add(g); const side = (P - 0.12 - w) / 2, T = 0.5, H = 7.5;
    for (const s of [-1, 1]) box(g, face, side, H, T, s * (w + side) / 2, H / 2, -T / 2, { bevel: 0.01, shift: i * 1.7 });
    box(g, face, w, H - h, T, 0, h + (H - h) / 2, -T / 2, { shift: i * 1.7 }); box(g, M.black, 0.12, H, 0.3, P / 2, H / 2, -0.35);
    const R = P - 0.3, z = -T - depth / 2, top = 3.5; box(g, ground, R, 0.1, depth + T, 0, -0.05, -(depth + T) / 2); box(g, wall, R, 0.1, depth, 0, top, z); box(g, wall, R, top, 0.1, 0, top / 2, -T - depth);
    for (const s of [-1, 1]) box(g, wall, 0.1, top, depth, s * R / 2, top / 2, z);
    for (const zz of [-1.3, -3, -4.7]) box(g, glow(light, power), R - 1, 0.02, 0.07, 0, top - 0.07, zz);
    box(g, M.bronze, w + 0.5, 0.05, 0.95, 0, h + 0.1, 0.4, { bevel: 0.01 }); box(g, glow(light, 24), w, 0.012, 0.04, 0, h + 0.068, 0.55); // canopy with a light line
    if (band) box(g, glow(light, 10), R, 0.03, 0.03, 0, 4.4, 0.02);
    for (const s of [-1, 1]) cyl(g, glow(light, 46), 0.05, 0.01, s * (w / 2 + 0.62), 0.006, 0.2);
    const d = new THREE.Group(); d.position.z = -0.22; g.add(d); const b = B[kind]?.(d, M); if (b?.cx) d.position.x = -b.cx; if (b) doors[i] = b; return g;
  };
  const plant = async (g, x, z, k = 1) => { cyl(g, dark, 0.36, 0.55, x, 0.275, z, "y", 64); const t = await model("pachira_aquatica_01", (o) => o.name.endsWith("_c")); t.scale.setScalar(k); t.position.set(x, 0.5, z); t.rotation.y = x * 3; g.add(t); };
  const shrub = async (x, n) => { box(scene, M.bronze, 1.25, 0.55, 0.5, x, 0.275, 0.55, { bevel: 0.006 }); for (let j = 0; j < 2; j++) { const s = await model("searsia_lucida", (o) => o.name.includes(["_c_", "_d_", "_e_"][(n + j) % 3])), y = new THREE.Box3().setFromObject(s).getSize(new THREE.Vector3()).y; s.scale.setScalar(0.95 / y); s.position.set(x - 0.28 + j * 0.56, 0.54, 0.55); s.rotation.y = n + j * 2; scene.add(s); } };

  // Home: a lobby.
  let g = bay(0, { w: 3.46, h: 2.56, face: lime, kind: "sliding", band: 1 });
  box(g, oak, 6.6, 3.3, 0.06, 0, 1.68, -5.6, { shift: 1 }); box(g, glow(warm, 26), 6.6, 0.02, 0.03, 0, 3.34, -5.5); box(g, wool, 3, 0.014, 2, 0.2, 0.007, -3.4);
  for (const [x, z, r] of [[-0.7, -3.5, 0.9], [1.15, -3.5, -0.9]]) { const c = await model("modern_arm_chair_01"); c.position.set(x, 0.015, z); c.rotation.y = r; g.add(c); } const tb = await model("coffee_table_round_01"); tb.position.set(0.22, 0.015, -3.1); g.add(tb); await plant(g, 2.1, -4.6, 1.5); await plant(g, -2, -4.7, 1.3);

  // Products: a showroom with the parts on plinths.
  g = bay(1, { w: 4.06, h: 2.56, face: slate, kind: "telescopic", wall: phys({ color: 0x7c7f78, roughness: 0.9 }), power: 24 });
  const plinth = (x, z, h, w = 0.7) => { box(g, lime, w, h, 0.6, x, h / 2, z, { bevel: 0.006 }); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 32), glow(0xffe9cf, 190)); s.position.set(x, 3.36, z + 0.5); g.add(s); };
  plinth(0, -2.7, 0.85, 1.7); const u = driveUnit(M, { len: 1.5, cover: 1, sensor: false }); u.position.set(0, 0.95, -2.6); u.scale.setScalar(1.05); g.add(u);
  plinth(-1.75, -3.5, 1); const r1 = radar(M); r1.scale.setScalar(2.6); r1.position.set(-1.75, 1.12, -3.4); g.add(r1);
  plinth(1.75, -3.5, 0.6); const mini = new THREE.Group(); B.revolving(mini, M).move(0, 0.2); mini.scale.setScalar(0.24); mini.position.set(1.75, 0.6, -3.4); g.add(mini);
  for (const x of [-0.9, 0, 0.9]) { const l = leaf(0.8, 2.3, x ? M.anod : M.bronze, glass()); l.position.set(x, 0.05, -5.2); g.add(l); } box(g, glow(0xffe2c0, 12), 5.6, 0.03, 0.03, 0, 2.75, -5.6);

  // Solutions: step-free, hands-free. A bright hall behind a powered swing door.
  g = bay(2, { w: 1.96, h: 2.5, face: oak, kind: "swing", wall: white, light: 0xfff0de, power: 17 });
  for (const y of [0.72, 0.95]) cyl(g, M.steel, 0.022, 3.6, -2.2, y, -3.2, "z", 24); for (const s of [-1, 1]) cyl(g, M.steel, 0.022, 4.6, 0, 0.9, -5.35, "x", 24);
  box(g, sage, 6.9, 1.1, 0.04, 0, 0.55, -5.62); await plant(g, 1.5, -4.6, 1.5); box(g, oak, 1.5, 0.08, 0.45, -0.75, 0.45, -5, { bevel: 0.01 }); for (const x of [-1.35, -0.15]) box(g, M.steel, 0.04, 0.42, 0.4, x, 0.21, -5);
  box(g, M.steel, 0.14, 1.05, 0.1, -1.55, 0.525, 0.85, { bevel: 0.01 }); cyl(g, glow(0x9dd6ff, 5), 0.048, 0.012, -1.55, 0.92, 0.905, "z", 48); cyl(g, M.steel, 0.036, 0.016, -1.55, 0.92, 0.908, "z", 48);
  box(g, lime, 1.7, 0.02, 1.9, 0.05, 0.004, 0.95, { bevel: 0.006 });

  // Industries: a loading bay.
  g = bay(3, { w: 3.22, h: 2.86, face: conc, wall: phys({ color: 0x8d928d, roughness: 0.95 }), light: 0xf4f1e6, power: 20, kind: "industrial", ground: conc }); doors[3].lift = 1;
  for (const x of [-1.75, 0, 1.75]) { for (const k of [-0.82, 0.82]) for (const z of [-4.2, -5.1]) box(g, phys({ color: 0x35566b, roughness: 0.5, metalness: 0.3 }), 0.07, 3.1, 0.07, x + k, 1.55, z); for (const y of [0.1, 1.15, 2.2]) { for (const z of [-4.2, -5.1]) box(g, phys({ color: 0xc9772c, roughness: 0.5 }), 1.64, 0.1, 0.05, x, y, z); for (let j = 0; j < 3; j++) { const s = 0.36 + ((j * 7 + y * 10 + x * 4 + 20) % 4) * 0.06; box(g, card, 0.44, s, 0.5, x - 0.52 + j * 0.52, y + 0.05 + s / 2, -4.5, { bevel: 0.006 }); } } }
  for (const k of [0, 1, 2]) box(g, oak, 1.1, 0.04, 0.9, 1, 0.1 + k * 0.13, -2.5, { bevel: 0.004 }); box(g, card, 0.95, 0.7, 0.75, 1, 0.75, -2.5, { bevel: 0.008 });
  for (const s of [-1, 1]) { cyl(g, phys({ color: 0xd2a13a, roughness: 0.55 }), 0.075, 0.95, s * 1.95, 0.475, 0.75); cyl(g, M.black, 0.077, 0.12, s * 1.95, 0.62, 0.75); }

  // About us: the workshop, behind one wide sliding leaf.
  g = bay(4, { w: 2.7, h: 2.5, face: sand, wall: phys({ color: 0xb9ad99, roughness: 0.95 }), power: 18 });
  const lf = leaf(2.75, 2.46, M.black, glass(), { stile: 0.07 }); for (const x of [-0.46, 0.46]) box(lf, M.black, 0.03, 2.3, 0.04, x, 1.2, 0); box(lf, M.black, 2.6, 0.03, 0.04, 0, 1.25, 0); lf.position.set(0, 0.015, 0.06); g.add(lf); box(g, M.black, 5.4, 0.07, 0.05, 1.25, 2.52, 0.05); cyl(lf, M.brass, 0.014, 0.5, -1.2, 1.1, 0.06); for (const x of [-1, 1]) cyl(lf, M.steel, 0.06, 0.02, x, 2.5, 0.04, "z"); doors[4] = { move: (o) => (lf.position.x = o * 2.5) };
  box(g, oak, 2.6, 0.09, 0.85, -0.1, 0.9, -3, { bevel: 0.008 }); for (const x of [-1.25, 1.05]) for (const z of [-2.7, -3.3]) box(g, M.black, 0.07, 0.86, 0.07, x, 0.43, z); box(g, oak, 2.3, 0.04, 0.7, -0.1, 0.25, -3);
  const u2 = driveUnit(M, { len: 1.5, cover: 1, sensor: false }); u2.position.set(-0.15, 1.02, -2.9); g.add(u2); for (let j = 0; j < 3; j++) box(g, [M.black, sage, card][j], 0.4, 0.22, 0.4, -0.85 + j * 0.72, 0.38, -3, { bevel: 0.01 });
  for (const x of [-0.85, 0.6]) { cyl(g, M.black, 0.006, 1.1, x, 2.95, -2.9, "y", 12); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 0.2, 48, 1, true), phys({ color: 0x1d2a22, roughness: 0.4, side: THREE.DoubleSide })); s.position.set(x, 2.32, -2.9); g.add(s); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), glow(0xffcf95, 60)); bulb.position.set(x, 2.28, -2.9); g.add(bulb); }
  box(g, oak, 3.2, 1.3, 0.04, -0.4, 2, -5.6, { shift: 3 }); for (let j = 0; j < 11; j++) { const L = 0.22 + (j % 4) * 0.09, x = -1.8 + j * 0.28; box(g, j % 3 ? M.steel : M.brass, 0.028, L, 0.02, x, 2.35 - L / 2, -5.55, { bevel: 0.004 }); box(g, j % 2 ? M.black : sage, 0.05, 0.16, 0.035, x, 2.35 - L - 0.07, -5.55, { bevel: 0.01 }); }
  for (let j = 0; j < 4; j++) { const l = leaf(0.85, 2.2, j % 2 ? M.anod : M.bronze, glass(), { pane: j < 3 }); l.position.set(2.1 + j * 0.06, 0.03, -4.3 - j * 0.22); l.rotation.x = -0.1; g.add(l); }

  // Contact: a reception desk behind a revolving door.
  g = bay(5, { w: 3.02, h: 2.76, face: lime, kind: "revolving", power: 20, band: 1 });
  box(g, sage, 6.9, 3.4, 0.06, 0, 1.7, -5.6); box(g, oak, 2.9, 1.04, 0.6, 0, 0.52, -4.1, { bevel: 0.01, shift: 2 }); box(g, lime, 3.05, 0.05, 0.75, 0, 1.065, -4.1, { bevel: 0.008 }); box(g, glow(warm, 12), 2.8, 0.015, 0.02, 0, 0.03, -3.79);
  for (const x of [-0.9, 0, 0.9]) { cyl(g, M.black, 0.005, 1.2, x, 2.9, -4, "y", 12); const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24), glow(0xffd9ab, 12)); s.position.set(x, 2.24, -4); g.add(s); } await plant(g, 2.3, -4.6, 1.5); await plant(g, -2.3, -4.6, 1.4);

  for (let i = 0; i < 7; i++) await shrub((i - 0.5) * P, i);
  // Street ends: plain walls, so the first and last picture have neighbours.
  for (const i of [-1, 6]) box(scene, i < 0 ? conc : slate, P * 2, 7.5, 0.5, i < 0 ? -P * 1.5 + 0.06 : P * 6.5 - 0.06, 3.75, -0.25);
  const camera = new THREE.PerspectiveCamera(24, 2.6, 0.1, 120);
  return { scene, camera, exposure: 1.15, pose(t, aspect) {
    const at = t * 5, wide = aspect > 2; doors.forEach((d, i) => d.move(smooth(clamp(1.22 - Math.abs(at - i) * 2.1)), (at - i) * 0.5 + 0.12));
    camera.aspect = aspect; camera.fov = wide ? 24 : 30; const x = at * P - (wide ? 2.15 : 0); camera.position.set(x - (wide ? 0.9 : 0), 1.5, wide ? 9.2 : 8.6); camera.lookAt(x, wide ? 1.62 : 1.55, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
  } };
}
