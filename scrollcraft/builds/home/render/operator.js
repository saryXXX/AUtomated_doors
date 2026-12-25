// A complete sliding-door drive unit, modelled part by part. Origin: centre of the rail, front is +z.
import * as THREE from "three/webgpu";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, cyl, phys, glow } from "./kit.js";

const wire = (g, mat, pts, r = 0.0032) => {
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.35), 60, r, 10), mat);
  g.add(m); return m;
};
const bolt = (g, M, x, y, z, r = 0.006) => { const b = cyl(g, M.steel, r, 0.006, x, y, z, "z", 6); cyl(g, M.black, r * 0.45, 0.0066, x, y, z, "z", 6); return b; };

export function driveUnit(M, { len = 2.4, cover = 0, sensor = true, moving = false } = {}) {
  const g = new THREE.Group(), h2 = len / 2;
  const cast = phys({ color: 0x8f918e, metalness: 1, roughness: 0.5 });
  const dark = phys({ color: 0x17191a, roughness: 0.38 });
  const nylon = phys({ color: 0x1a1b1b, roughness: 0.5 });
  const belt = phys({ color: 0x0b0b0b, roughness: 0.75 });
  // Extruded carrier: back plate with ribs, top lip, rail seat.
  box(g, M.anod, len, 0.17, 0.008, 0, 0.085, -0.06, { bevel: 0.001 });
  for (const y of [0.048, 0.112, 0.15]) box(g, M.anod, len, 0.005, 0.014, 0, y, -0.05, { bevel: 0.001 });
  box(g, M.anod, len, 0.006, 0.13, 0, 0.172, 0.002, { bevel: 0.001 });
  box(g, M.anod, len, 0.012, 0.05, 0, 0.004, -0.036, { bevel: 0.002 });
  cyl(g, M.steel, 0.006, len, 0, 0.0145, -0.018, "x", 24);
  for (const s of [-1, 1]) box(g, M.anod, 0.006, 0.176, 0.132, s * h2, 0.087, 0.002, { bevel: 0.002 });

  // Motor, gearbox, drive pulley.
  const mx = -h2 + 0.3, by = 0.098, bz = 0.004, pr = 0.021;
  cyl(g, dark, 0.034, 0.17, mx - 0.12, by + 0.006, bz, "x", 64);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const f = box(g, dark, 0.13, 0.005, 0.004, mx - 0.12, by + 0.006 + Math.sin(a) * 0.0355, bz + Math.cos(a) * 0.0355); f.rotation.x = -a; }
  cyl(g, M.anod, 0.0345, 0.012, mx - 0.032, by + 0.006, bz, "x", 64); cyl(g, M.anod, 0.0345, 0.014, mx - 0.208, by + 0.006, bz, "x", 64);
  box(g, cast, 0.078, 0.086, 0.07, mx + 0.012, by + 0.004, bz - 0.012, { bevel: 0.008 });
  for (const [dx, dy] of [[-0.026, 0.034], [0.026, 0.034], [-0.026, -0.03], [0.026, -0.03]]) bolt(g, M, mx + 0.012 + dx, by + 0.004 + dy, bz + 0.0255, 0.005);
  const px = mx + 0.012, ix = h2 - 0.14, zp = bz + 0.042;
  const teeth = [];
  for (const x of [px, ix]) {
    cyl(g, M.steel, pr - 0.0015, 0.02, x, by, zp, "z", 64); cyl(g, M.anod, pr + 0.006, 0.0022, x, by, zp + 0.0112, "z", 64); cyl(g, M.anod, pr + 0.006, 0.0022, x, by, zp - 0.0112, "z", 64);
    cyl(g, M.brass, 0.0065, 0.027, x, by, zp, "z", 24); bolt(g, M, x, by, zp + 0.0135, 0.0045);
  }
  box(g, M.anod, 0.06, 0.075, 0.03, ix, by, bz - 0.02, { bevel: 0.004 });
  // Toothed belt: flat runs, returns, and real teeth.
  const L = ix - px;
  for (const s of [-1, 1]) {
    box(g, belt, L, 0.0022, 0.016, (px + ix) / 2, by + s * (pr + 0.0012), zp);
    for (let x = px; x < ix; x += 0.005) { const t = new THREE.BoxGeometry(0.0026, 0.0018, 0.016); t.translate(x, by + s * (pr - 0.0004), zp); teeth.push(t); }
  }
  for (const [x, a] of [[px, Math.PI / 2], [ix, -Math.PI / 2]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(pr + 0.0022, pr + 0.0022, 0.016, 48, 1, true, 0, Math.PI), belt.clone()); r.material.side = THREE.DoubleSide;
    r.rotation.set(Math.PI / 2, 0, 0); r.rotation.order = "ZYX"; r.rotation.z = a === Math.PI / 2 ? Math.PI : 0; r.rotation.x = Math.PI / 2; r.position.set(x, by, zp); g.add(r);
  }
  g.add(new THREE.Mesh(mergeGeometries(teeth), belt));

  // Carriages with rollers.
  // With `moving`, they hang in their own group so a film can run them along the rail with the leaf.
  const cg = moving ? new THREE.Group() : g;
  if (moving) g.add(cg);
  for (const [cx, up] of [[-0.42, 1], [-0.1, 1], [0.12, -1], [0.44, -1]]) {
    box(cg, M.steel, 0.15, 0.058, 0.005, cx, 0.022, 0.012, { bevel: 0.0015 });
    for (const dx of [-0.048, 0.048]) {
      cyl(cg, nylon, 0.0165, 0.011, cx + dx, 0.0365, -0.004, "z", 48); cyl(cg, M.steel, 0.0075, 0.02, cx + dx, 0.0365, 0.004, "z", 32); bolt(cg, M, cx + dx, 0.0365, 0.018, 0.0055);
    }
    box(cg, M.steel, 0.034, 0.006, 0.03, cx, -0.008, 0.002, { bevel: 0.001 }); cyl(cg, M.steel, 0.005, 0.04, cx, -0.026, 0.002, "y", 20); cyl(cg, M.steel, 0.0095, 0.007, cx, -0.016, 0.002, "y", 6);
    if (Math.abs(cx) < 0.3) { box(cg, M.anod, 0.05, 0.02, 0.03, cx, by + up * pr, zp - 0.001, { bevel: 0.002 }); box(cg, M.anod, 0.018, 0.07, 0.004, cx, 0.062 + (up > 0 ? 0.012 : 0), 0.026, { bevel: 0.001 }); bolt(cg, M, cx - 0.015, by + up * pr, zp + 0.016, 0.004); bolt(cg, M, cx + 0.015, by + up * pr, zp + 0.016, 0.004); }
  }

  // Controller: finned housing, display, terminals, and dressed cables.
  const kx = h2 - 0.46;
  box(g, dark, 0.3, 0.052, 0.072, kx, 0.146 - 0.004, -0.012, { bevel: 0.004 });
  // (it sits above the belt, behind the cover line)
  box(g, phys({ color: 0x06110c, roughness: 0.06 }), 0.052, 0.022, 0.002, kx - 0.1, 0.146, 0.0245, { bevel: 0.001 });
  for (let i = 0; i < 3; i++) box(g, glow(0xb9ffb0, 5), 0.0075, i === 1 ? 0.0105 : 0.0016, 0.0005, kx - 0.113 + i * 0.013, 0.146, 0.0258);
  for (let i = 0; i < 2; i++) cyl(g, phys({ color: 0xd8dad6, roughness: 0.5 }), 0.0042, 0.004, kx - 0.058 + i * 0.013, 0.146, 0.026, "z", 24);
  const term = phys({ color: 0x3f7a52, roughness: 0.45 });
  for (let i = 0; i < 9; i++) { box(g, term, 0.0092, 0.018, 0.016, kx - 0.018 + i * 0.0102, 0.148, 0.03, { bevel: 0.001 }); cyl(g, M.steel, 0.0025, 0.002, kx - 0.018 + i * 0.0102, 0.151, 0.0385, "z", 12); }
  for (let i = 0; i < 12; i++) box(g, dark, 0.0035, 0.044, 0.012, kx + 0.092 + i * 0.0046, 0.144, 0.0285, { bevel: 0.0006 });
  const cols = [0x8a2f22, 0x1d1f20, 0xc7a77a, 0x3d4f72, 0xd9d8d2].map((c) => phys({ color: c, roughness: 0.45 }));
  cols.forEach((m, i) => { const x = kx - 0.018 + i * 0.0102; wire(g, m, [[x, 0.138, 0.034], [x - 0.01, 0.126, 0.036], [x - 0.07, 0.133 + i * 0.0035, 0.006 - i * 0.002], [kx - 0.28, 0.143 + i * 0.0045, -0.028], [-0.2, 0.15 + i * 0.0035, -0.04], [mx + 0.14, 0.15 + i * 0.003, -0.04], [mx - 0.02, 0.152, -0.03]], 0.0023); });
  for (const x of [-0.62, -0.28, 0.06]) box(g, M.rubber, 0.008, 0.026, 0.01, x, 0.157, -0.036, { bevel: 0.002 });

  // Cover: lifts away along a small arc.
  if (cover < 1) {
    const c = new THREE.Group();
    box(c, M.anod, len + 0.004, 0.172, 0.003, 0, 0.088, 0.071, { bevel: 0.0012 });
    box(c, M.anod, len + 0.004, 0.003, 0.02, 0, 0.0035, 0.062, { bevel: 0.001 });
    c.position.set(0, cover * 0.34, cover * 0.16); c.rotation.x = -cover * 0.5; g.add(c);
  }
  if (sensor) { const s = radar(M); s.position.set(0, -0.0, 0.092); s.scale.setScalar(0.8); if (cover >= 1) s.position.set(0, -0.055, 0.055); g.add(s); }
  g.userData = { mx, kx, ix, by, carriages: moving ? cg : null };
  return g;
}

/** Radar motion sensor: curved housing, dark lens, status light, cable gland. */
export function radar(M, lit = 0x9dff8a) {
  const g = new THREE.Group();
  const shell = phys({ color: 0x141516, roughness: 0.36 }), lens = phys({ color: 0x030303, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 });
  box(g, shell, 0.26, 0.062, 0.05, 0, 0, 0, { bevel: 0.016 });
  const l = box(g, lens, 0.2, 0.036, 0.024, 0, -0.008, 0.017, { bevel: 0.011 }); l.rotation.x = 0.16;
  box(g, M.anod, 0.262, 0.003, 0.052, 0, 0.0165, 0, { bevel: 0.0014 });
  const led = glow(lit, 14);
  box(g, led, 0.012, 0.0028, 0.002, 0.082, 0.0235, 0.0245);
  g.userData.led = led;
  return g;
}
