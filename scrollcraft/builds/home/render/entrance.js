// The film set: a limestone facade at dusk, a bi-parting glass entrance, a warm oak lobby.
import * as THREE from "three/webgpu";
import { box, cyl, scan, phys, glow, glass, model, hdri, metals, leaf } from "./kit.js";

const clamp = (x) => Math.min(1, Math.max(0, x));
const span = (t, a, b) => clamp((t - a) / (b - a));
const smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10);

export async function build(opts = {}) {
  const scene = new THREE.Scene();
  const env = await hdri("modern_evening_street");
  scene.environment = env; scene.background = env;
  scene.environmentIntensity = 0.8; scene.backgroundIntensity = 0.8;
  scene.environmentRotation.y = scene.backgroundRotation.y = 1.9;

  const M = metals();
  const [stone, stoneIn, paving, oak, floor, plaster, wool] = await Promise.all([
    scan("marble_01", { m: 3.2, filter: "saturate(.5) brightness(1.04) sepia(.08)", rough: 1.1 }),
    scan("marble_01", { m: 3.6, filter: "saturate(.26) brightness(1.22)", rough: 0.9, normal: 0.7 }),
    scan("granite_tile_03", { m: 2.4, filter: "saturate(.25) brightness(.8) contrast(.7) sepia(.15)", noRough: true, rough: 0.24, normal: 0.35 }),
    scan("oak_veneer_01", { m: 1.6, filter: "saturate(.82) brightness(.92)", rough: 0.9 }),
    scan("brushed_concrete", { m: 4.5, filter: "saturate(.45) brightness(1.75) contrast(.8)", noRough: true, rough: 0.13, normal: 0.06, clearcoat: 0.4, clearcoatRoughness: 0.05 }),
    phys({ color: 0xe6e1d8, roughness: 0.85 }),
    scan("poly_wool_herringbone", { m: 0.7, filter: "sepia(.35) brightness(1.25)", rough: 1 }),
  ]);
  const gl = glass();
  const warm = 0xffd3a6;

  // ---------- Exterior ----------
  box(scene, paving, 40, 0.2, 18, 0, -0.1, 9);
  const W = 6.3, H = 3.25, wallT = 0.7; // structural opening
  box(scene, stone, 12, 9, wallT, -W / 2 - 6, 4.5, -wallT / 2);
  box(scene, stone, 12, 9, wallT, W / 2 + 6, 4.5, -wallT / 2);
  box(scene, stone, W, 5.8, wallT, 0, H + 2.9, -wallT / 2);
  // Bronze portal lining, standing proud of the stone.
  const pd = 1.15, pt = 0.07;
  box(scene, M.bronze, pt, H + pt, pd, -W / 2 + pt / 2, (H + pt) / 2, -0.12, { bevel: 0.005 });
  box(scene, M.bronze, pt, H + pt, pd, W / 2 - pt / 2, (H + pt) / 2, -0.12, { bevel: 0.005 });
  box(scene, M.bronze, W - pt * 2, pt, pd, 0, H + pt / 2, -0.12, { bevel: 0.005 });
  // Slim light line tucked behind the portal edge, washing the soffit.
  box(scene, glow(warm, 16), W - 0.5, 0.012, 0.03, 0, H - 0.008, 0.2);
  // Threshold plate and entrance mat.
  box(scene, M.anod, W - pt * 2, 0.012, 0.22, 0, 0.006, -0.26, { bevel: 0.003 });
  for (let i = 0; i < 34; i++) box(scene, M.rubber, 3.4, 0.012, 0.034, 0, 0.004, 0.22 + i * 0.045);
  for (const s of [-1, 1]) {
    const px = s * 4.35;
    box(scene, M.bronze, 1.5, 0.62, 0.62, px, 0.31, 0.75, { bevel: 0.006 });
    box(scene, M.rubber, 1.42, 0.02, 0.54, px, 0.615, 0.75);
    for (let i = 0; i < 3; i++) {
      const sh = await model("searsia_lucida", (o) => o.name.includes(["_c_", "_d_", "_e_"][i]));
      const b = new THREE.Box3().setFromObject(sh).getSize(new THREE.Vector3());
      const k = 1.05 / b.y; sh.scale.setScalar(k * (0.85 + 0.12 * i));
      sh.position.set(px + (i - 1) * 0.42, 0.6, 0.75); sh.rotation.y = i * 2.1 + s; scene.add(sh);
    }
    // Recessed uplight grazing the stone.
    cyl(scene, glow(warm, 60), 0.05, 0.01, s * 3.5, 0.008, 0.16);
  }

  // ---------- Entrance system ----------
  const z0 = -0.26, lh = 2.5, iw = W - pt * 2, lw = iw / 4 + 0.035;
  const head = 0.2, hy = lh + 0.03 + head / 2;
  box(scene, M.bronze, iw, head, 0.2, 0, hy, z0 + 0.01, { bevel: 0.006 });
  box(scene, M.black, iw - 0.02, 0.006, 0.205, 0, hy - head / 2 + 0.018, z0 + 0.01);
  const fy = hy + head / 2; // glazed fanlight above the operator
  const fan = new THREE.Mesh(new THREE.PlaneGeometry(iw, H - fy), gl); fan.position.set(0, (H + fy) / 2, z0 - 0.03); scene.add(fan);
  for (const x of [-iw / 4, iw / 4]) box(scene, M.bronze, 0.045, H - fy, 0.06, x, (H + fy) / 2, z0 - 0.03, { bevel: 0.003 });
  // Fixed side screens, behind the running leaves.
  for (const s of [-1, 1]) { const f = leaf(iw / 4 + 0.03, lh, M.bronze, gl); f.position.set(s * (iw * 3) / 8, 0.014, z0 - 0.055); scene.add(f); }
  // Running leaves, with the two rows of visibility marks glass doors carry.
  const dots = phys({ color: 0xe9ece8, roughness: 0.7 });
  const leaves = [-1, 1].map((s) => {
    const g = leaf(lw, lh - 0.012, M.bronze, gl);
    box(g, M.rubber, 0.012, lh - 0.06, 0.03, (-s * lw) / 2 + s * -0.004, lh / 2, 0);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 17; i++) box(g, dots, 0.026, 0.026, 0.001, -lw / 2 + 0.12 + i * ((lw - 0.24) / 16), r ? 1.5 : 0.95, 0.003);
    g.userData = { s, closed: (s * lw) / 2 + s * 0.005, travel: s * (iw / 4 - 0.03) };
    g.position.set(g.userData.closed, 0.02, z0 + 0.025); scene.add(g); return g;
  });
  // Radar sensor over the opening.
  box(scene, M.black, 0.3, 0.062, 0.058, 0, hy - 0.02, z0 + 0.135, { bevel: 0.018 });
  box(scene, phys({ color: 0x050505, roughness: 0.08 }), 0.2, 0.03, 0.01, 0, hy - 0.024, z0 + 0.163, { bevel: 0.004 });
  const led = glow(0x9dff8a, 6); box(scene, led, 0.012, 0.005, 0.004, 0.118, hy - 0.01, z0 + 0.165);

  // ---------- Lobby ----------
  const L = { w: 13, d: 17, h: 5.4 }, zf = -wallT, zb = zf - L.d;
  box(scene, floor, L.w, 0.2, L.d + wallT, 0, -0.1, zf - L.d / 2 + wallT / 2);
  for (let i = 0; i <= 9; i++) box(scene, M.black, 0.005, 0.002, L.d, -L.w / 2 + 0.2 + i * 1.5 - 0.35, 0.0006, zf - L.d / 2);
  for (let i = 0; i <= 11; i++) box(scene, M.black, L.w, 0.002, 0.005, 0, 0.0006, zf - 0.4 - i * 1.5);
  box(scene, stoneIn, 0.3, L.h, L.d, L.w / 2 + 0.15, L.h / 2, zf - L.d / 2);
  box(scene, plaster, L.w, L.h - H, 0.1, 0, (L.h + H) / 2, zf - 0.05);
  for (const s of [-1, 1]) box(scene, plaster, (L.w - W) / 2, H, 0.1, (s * (L.w + W)) / 4, H / 2, zf - 0.05);
  // Left wall: oak fins over a dark ground, grazed from above.
  box(scene, phys({ color: 0x17120d, roughness: 0.9 }), 0.2, L.h, L.d, -L.w / 2 - 0.1, L.h / 2, zf - L.d / 2);
  for (let i = 0, n = Math.floor(L.d / 0.115); i < n; i++) box(scene, oak, 0.09, L.h - 0.24, 0.05, -L.w / 2 + 0.05, (L.h - 0.24) / 2 + 0.06, zf - 0.1 - i * 0.115, { bevel: 0.003, shift: i * 0.31 });
  box(scene, glow(warm, 60), 0.05, 0.02, L.d - 0.4, -L.w / 2 + 0.28, L.h - 0.05, zf - L.d / 2);
  // Ceiling: plaster field around a long skylight with deep reveals.
  const sk = { w: 4.6, d: 11, z: zf - 8.2, t: 1.1 };
  const cy = L.h + 0.1, side = (L.w - sk.w) / 2;
  for (const s of [-1, 1]) box(scene, plaster, side, 0.2, L.d, s * (sk.w + side) / 2, cy, zf - L.d / 2);
  const zA = sk.z + sk.d / 2, zB = sk.z - sk.d / 2;
  box(scene, plaster, sk.w, 0.2, zf - zA, 0, cy, (zf + zA) / 2);
  box(scene, plaster, sk.w, 0.2, zB - zb, 0, cy, (zB + zb) / 2);
  for (const s of [-1, 1]) box(scene, plaster, 0.1, sk.t, sk.d, s * (sk.w / 2 + 0.05), L.h + sk.t / 2, sk.z);
  for (const z of [zA + 0.05, zB - 0.05]) box(scene, plaster, sk.w, sk.t, 0.1, 0, L.h + sk.t / 2, z);
  for (let i = 0; i <= 8; i++) box(scene, oak, sk.w, 0.42, 0.07, 0, L.h + 0.42, zA - 0.3 - i * 1.3, { bevel: 0.004, shift: i });
  // Warm cove around the skylight, and long recessed light lines each side.
  for (const s of [-1, 1]) {
    box(scene, glow(warm, 44), 0.04, 0.02, sk.d, s * (sk.w / 2 - 0.03), L.h + 0.06, sk.z);
    box(scene, glow(0xffdcb8, 46), 0.05, 0.006, L.d - 1.5, s * 4.2, L.h - 0.002, zf - L.d / 2);
  }
  // Back wall: limestone with a lit oak niche and the reception desk.
  box(scene, stoneIn, L.w, L.h, 0.3, 0, L.h / 2, zb - 0.15);
  box(scene, oak, 5.4, 2.9, 0.08, 0.6, 1.45, zb + 0.05, { shift: 2 });
  box(scene, glow(warm, 34), 5.4, 0.015, 0.03, 0.6, 2.93, zb + 0.06);
  for (let i = 1; i < 6; i++) box(scene, M.black, 0.006, 2.9, 0.004, 0.6 - 2.7 + i * 0.9, 1.45, zb + 0.092);
  box(scene, stoneIn, 3.6, 1.02, 0.75, 0.6, 0.55, zb + 2.1, { bevel: 0.012, shift: 1.3 });
  box(scene, M.bronze, 3.72, 0.035, 0.85, 0.6, 1.08, zb + 2.1, { bevel: 0.006 });
  box(scene, glow(warm, 14), 3.5, 0.012, 0.02, 0.6, 0.03, zb + 2.49);
  // Slim pendants over the desk.
  for (let i = 0; i < 3; i++) {
    const x = -0.6 + i * 1.2; cyl(scene, M.brass, 0.045, 0.34, x, 2.35, zb + 2.1); cyl(scene, M.black, 0.004, L.h - 2.5, x, (L.h + 2.5) / 2, zb + 2.1, "y", 12);
    cyl(scene, glow(0xffd9ab, 40), 0.036, 0.004, x, 2.178, zb + 2.1);
  }
  // Planting: trees in round stone benches.
  const trees = [[3.5, -6.0, 2.5, "d", 0.4], [4.1, -13.4, 2.7, "d", 3.6], [-4.6, -15.4, 2.3, "c", 2.2]];
  for (const [x, z, k, v, r] of trees) {
    cyl(scene, stoneIn, 0.85, 0.42, x, 0.21, z, "y", 96); cyl(scene, M.rubber, 0.72, 0.03, x, 0.415, z);
    cyl(scene, glow(warm, 9), 0.79, 0.02, x, 0.012, z, "y", 96);
    const t = await model("pachira_aquatica_01", (o) => o.name.endsWith("_" + v)); t.scale.setScalar(k); t.position.set(x, 0.42, z); t.rotation.y = r; scene.add(t);
    for (let j = 0; j < 5; j++) { const u = await model("pachira_aquatica_01", (o) => o.name.endsWith("_b")); const a = j * 1.256 + r; u.scale.setScalar(0.75 + (j % 3) * 0.18); u.position.set(x + Math.cos(a) * 0.48, 0.42, z + Math.sin(a) * 0.48); u.rotation.y = a * 2; scene.add(u); }
  }
  // A long stone bench floating along the oak wall.
  box(scene, stoneIn, 0.62, 0.14, 9.5, -5.75, 0.4, -8.6, { bevel: 0.01, shift: 0.7 });
  box(scene, M.black, 0.36, 0.33, 9.1, -5.8, 0.165, -8.6);
  box(scene, glow(warm, 12), 0.012, 0.012, 9.0, -5.6, 0.318, -8.6);
  // Lounge, right of the axis between the trees.
  for (const [x, z, r] of [[2.2, -8.9, 0.95], [2.05, -10.7, 2.1], [4.3, -9.9, -1.6]]) { const c = await model("modern_arm_chair_01"); c.position.set(x, 0.012, z); c.rotation.y = r; scene.add(c); }
  const tb = await model("coffee_table_round_01"); tb.position.set(3.1, 0.012, -9.8); scene.add(tb);
  box(scene, wool, 3.3, 0.012, 3.4, 3.15, 0.006, -9.85, { bevel: 0.004 });

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 200);
  /** t in 0..1 is the whole shot. The doors lead; the camera follows through. */
  const pose = (t, aspect) => {
    const portrait = aspect < 1;
    if (opts.close) { // closing angle: fixed camera, the leaves part once, stone wall left clear for copy
      const k = opts.even ? t : smoother(span(t, 0, 1)); for (const g of leaves) g.position.x = g.userData.closed + g.userData.travel * k;
      camera.aspect = aspect; camera.fov = portrait ? 46 : 36;
      if (portrait) { camera.position.set(-2.2, 1.5, 9.6); camera.lookAt(-0.5, 3.35, 0); } else { camera.position.set(-5.6, 1.55, 8.6); camera.lookAt(-2.55, 2.0, 0); }
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true); return;
    }
    const o = span(t, 0.03, 0.52);
    const open = 1 - Math.pow(1 - smoother(Math.pow(o, 0.86)), 1.15); // quick start, long soft check
    for (const g of leaves) g.position.x = g.userData.closed + g.userData.travel * open;
    const go = span(t, 0.2, 1), e = go < 1 ? smoother(go) * 0.55 + (go * go * (3 - 2 * go)) * 0.45 : 1;
    const zs = portrait ? 8.6 : 7.4, ze = portrait ? -2.4 : -3.0;
    camera.aspect = aspect; camera.fov = portrait ? 50 : 38;
    camera.position.set(0, 1.5 + 0.1 * e, zs + (ze - zs) * e);
    const lx = portrait ? 0.9 : -2.3;
    camera.lookAt(lx * smoother(span(t, 0.45, 1)), 1.62 + (portrait ? 0.95 : 0.42) * e, camera.position.z - 10);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
  };
  return { scene, camera, pose, exposure: 1.25 };
}
