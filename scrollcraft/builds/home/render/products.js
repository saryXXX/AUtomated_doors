// Catalogue studio: every product on the same stage, same light, same lens family.
import * as THREE from "three/webgpu";
import { box, cyl, scan, phys, glow, glass, hdri, metals, leaf, model } from "./kit.js";
import { PhysicalCamera } from "three-gpu-pathtracer";
import { driveUnit, radar } from "./operator.js";

const V = (a) => new THREE.Vector3(...a);
const soft = (scene, w, h, i, pos, at, col = 0xfff3e6) => { const l = new THREE.RectAreaLight(col, i, w, h); l.position.set(...pos); l.lookAt(...at); scene.add(l); return l; };

async function base(envI = 0.32) {
  const scene = new THREE.Scene(); const env = await hdri("studio_small_08");
  scene.environment = env; scene.environmentIntensity = envI; scene.background = new THREE.Color(0xd9d5cc);
  return scene;
}
/** A plaster wall with one opening, polished floor, and a softly lit room behind. */
async function room(scene, M, w, h, { wall = 0xd8d3c8, warm = 0xffe8d0, back = 0xcdc8be, lit = 24, reveal = 0.24, floorTint = "saturate(.4) brightness(1.7) contrast(.75)" } = {}) {
  const pl = phys({ color: wall, roughness: 0.9 }), bk = phys({ color: back, roughness: 0.9 });
  const fl = await scan("brushed_concrete", { m: 4.5, filter: floorTint, noRough: true, rough: 0.2, normal: 0.06 });
  box(scene, fl, 24, 0.1, 20, 0, -0.05, 0);
  for (const s of [-1, 1]) box(scene, pl, 8, 6, reveal, s * (w / 2 + 4), 3, -reveal / 2);
  box(scene, pl, w, 6 - h, reveal, 0, h + (6 - h) / 2, -reveal / 2);
  box(scene, pl, 24, 0.1, 6, 0, 4.6, -3.2); box(scene, bk, 24, 6, 0.1, 0, 3, -5.2);
  const oak = await scan("oak_veneer_01", { m: 1.6, filter: "saturate(.8) brightness(.95)", rough: 0.9 });
  for (let i = 0; i < 26; i++) box(scene, oak, 0.09, 4.4, 0.05, -w / 2 - 0.1 + i * 0.13, 2.2, -5.1, { bevel: 0.003, shift: i * 0.31 });
  box(scene, glow(warm, lit), 14, 0.02, 0.3, 0, 4.53, -4.7); box(scene, glow(warm, lit * 0.6), 14, 0.02, 0.12, 0, 4.53, -2.2);
  soft(scene, 3.4, 3.4, 9, [-4.2, 4.6, 4.8], [0, 1.2, 0]);
  soft(scene, 1.2, 3, 5, [5.4, 2.4, 3], [0, 1.2, 0], 0xe9f1ff);
}
const header = (scene, M, met, w, y, { d = 0.17, h = 0.18, z = 0.1, sensor = true } = {}) => {
  box(scene, met, w, h, d, 0, y + h / 2, z, { bevel: 0.006 }); box(scene, M.black, w - 0.02, 0.005, d + 0.004, 0, y + 0.018, z);
  if (sensor) { const s = radar(M); s.position.set(0, y + h * 0.42, z + d / 2 + 0.022); scene.add(s); }
};
const dots = (g, lw, n = 13) => { const m = phys({ color: 0xe9ece8, roughness: 0.7 }); for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) box(g, m, 0.024, 0.024, 0.001, -lw / 2 + 0.12 + i * ((lw - 0.24) / (n - 1)), r ? 1.5 : 0.95, 0.004); };
const ground = async (scene, tint = 0xd5d0c6) => { // seamless sweep for small devices
  const pts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI / 2; pts.push([-1.2 - Math.sin(a) * 0.6, 0.6 - Math.cos(a) * 0.6]); }
  const s = new THREE.Shape(); s.moveTo(4, 0); for (const [x, y] of pts) s.lineTo(x, y); s.lineTo(-1.8, 5); s.lineTo(-1.9, 5); s.lineTo(-1.9, -0.1); s.lineTo(4, -0.1);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 14, bevelEnabled: false, curveSegments: 1 }), phys({ color: tint, roughness: 0.62 }));
  m.geometry.computeVertexNormals(); m.rotation.y = -Math.PI / 2; m.position.x = 7; scene.add(m);
};
const desk = async (scene, M, { w = 0.5 } = {}) => { // honed stone block the device rests on / is mounted to
  const st = await scan("marble_01", { m: 2.2, filter: "saturate(.25) brightness(1.2)", rough: 0.9, normal: 0.5 });
  return box(scene, st, w, w * 1.1, 0.12, 0, w * 0.55, -0.06, { bevel: 0.004, shift: 0.63 });
};

const B = {
  async "bi-parting-sliding-door"(s, M) {
    await room(s, M, 4.4, 2.5); const gl = glass(), w = 4.4, lw = w / 4 + 0.03, h = 2.36; header(s, M, M.bronze, w + 0.1, h + 0.02);
    for (const k of [-1, 1]) { const f = leaf(w / 4 + 0.03, h, M.bronze, gl); f.position.set(k * w * 0.375, 0.01, 0.02); s.add(f); const g = leaf(lw, h, M.bronze, gl); dots(g, lw); g.position.set(k * (lw / 2 + 0.62), 0.015, 0.1); s.add(g); }
    const g2 = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.1), gl); g2.position.set(0, 2.58, 0.02);
    return { cam: [-2.5, 1.5, 6.4], at: [-0.1, 1.27, 0], fov: 33 };
  },
  async "single-leaf-sliding-door"(s, M) {
    await room(s, M, 2.5, 2.5); const gl = glass(), w = 2.5, h = 2.34; header(s, M, M.anod, w + 0.1, h + 0.02);
    const f = leaf(w / 2 + 0.03, h, M.anod, gl); f.position.set(w / 4, 0.01, 0.02); s.add(f);
    const g = leaf(w / 2 + 0.04, h, M.anod, gl); dots(g, w / 2); g.position.set(-w / 4 + 0.78, 0.015, 0.1); s.add(g);
    return { cam: [2.3, 1.5, 5.8], at: [0.05, 1.27, 0], fov: 33 };
  },
  async "telescopic-bi-parting-door"(s, M) {
    await room(s, M, 5.6, 2.55); const gl = glass(), w = 5.6, lw = w / 6 + 0.04, h = 2.42; header(s, M, M.black, w + 0.1, h + 0.02, { d: 0.24, z: 0.12 });
    const bl = phys({ color: 0x1a1c1c, metalness: 0.6, roughness: 0.35 });
    for (const k of [-1, 1]) { const x = k * (w / 2 - lw / 2); [[x, 0.02], [x - k * 0.42, 0.09], [x - k * 0.84, 0.16]].forEach(([px, z], i) => { const g = leaf(lw, h, bl, gl, { stile: 0.045 }); if (i) dots(g, lw, 11); g.position.set(px, 0.012, z); s.add(g); }); }
    return { cam: [2.9, 1.5, 7.4], at: [0.1, 1.3, 0], fov: 34 };
  },
  async "hermetic-sliding-door"(s, M) {
    await room(s, M, 1.7, 2.2, { wall: 0xdfe3e0, back: 0xdfe6e3, warm: 0xf2f6ff, lit: 30, floorTint: "saturate(.1) brightness(1.9) contrast(.6) hue-rotate(90deg)" });
    const gr = new THREE.Group(); const st = phys({ color: 0xc9cdca, metalness: 1, roughness: 0.4 });
    for (const [w, h, x, y] of [[1.92, 0.62, 0, 0.31], [1.92, 0.78, 0, 1.91], [0.5, 0.9, -0.71, 1.07], [0.82, 0.9, 0.55, 1.07]]) box(gr, st, w, h, 0.06, x, y, 0);
    box(gr, st, 1.92, 2.3, 0.05, 0, 1.15, -0.006, { bevel: 0.006 }).visible = false;
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), glass()); gp.position.set(-0.16, 1.07, 0); gr.add(gp);
    for (const [w, h, x, y] of [[0.64, 0.02, -0.16, 0.62], [0.64, 0.02, -0.16, 1.52], [0.02, 0.92, -0.47, 1.07], [0.02, 0.92, 0.15, 1.07]]) box(gr, M.steel, w, h, 0.068, x, y, 0, { bevel: 0.003 });
    cyl(gr, M.steel, 0.016, 0.95, -0.78, 1.1, 0.085); for (const y of [0.72, 1.48]) cyl(gr, M.steel, 0.009, 0.06, -0.78, y, 0.055, "z");
    box(gr, M.rubber, 0.012, 2.3, 0.05, -0.965, 1.15, 0, { bevel: 0.004 });
    gr.position.set(0.5, 0.012, 0.06); s.add(gr);
    box(s, st, 3.5, 0.2, 0.17, 0.75, 2.43, 0.09, { bevel: 0.012 });
    box(s, phys({ color: 0xf0f2ef, roughness: 0.4 }), 0.1, 0.16, 0.03, -1.28, 1.15, 0.016, { bevel: 0.008 }); cyl(s, glow(0x8fffa6, 6), 0.012, 0.004, -1.28, 1.19, 0.033, "z", 32);
    return { cam: [-2.1, 1.5, 5.6], at: [0.25, 1.27, 0], fov: 33 };
  },
  async "swing-door-operator-set"(s, M) {
    await room(s, M, 1.2, 2.3); const met = M.bronze;
    box(s, met, 0.06, 2.3, 0.14, -0.57, 1.15, -0.02, { bevel: 0.004 }); box(s, met, 0.06, 2.3, 0.14, 0.57, 1.15, -0.02, { bevel: 0.004 }); box(s, met, 1.2, 0.06, 0.14, 0, 2.27, -0.02, { bevel: 0.004 });
    const p = new THREE.Group(), l = leaf(1.07, 2.2, met, glass(), { stile: 0.09, rail: 0.1 }); l.position.x = 0.535; p.add(l);
    cyl(p, M.steel, 0.014, 0.7, 0.98, 1.08, 0.08); for (const y of [0.8, 1.36]) cyl(p, M.steel, 0.008, 0.06, 0.98, y, 0.05, "z");
    p.position.set(-0.535, 0.012, 0.05); p.rotation.y = -0.86; s.add(p);
    const op = new THREE.Group(); box(op, M.anod, 0.72, 0.085, 0.12, 0, 0, 0, { bevel: 0.01 }); for (const k of [-1, 1]) box(op, M.black, 0.012, 0.087, 0.122, k * 0.36, 0, 0, { bevel: 0.01 }); op.position.set(-0.2, 2.42, 0.065); s.add(op);
    cyl(s, M.steel, 0.016, 0.03, -0.4, 2.365, 0.07); const a = V([-0.4, 2.352, 0.07]), e = V([-0.02, 2.352, 0.46]), f = V([-0.09, 2.2, 0.56]);
    const arm = (p0, p1) => { const d = p1.clone().sub(p0), m = box(s, M.steel, d.length(), 0.01, 0.028, 0, 0, 0, { bevel: 0.003 }); m.position.copy(p0).add(p1).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V([1, 0, 0]), d.normalize()); };
    arm(a, e); arm(e, V([-0.09, 2.34, 0.555])); cyl(s, M.steel, 0.012, 0.03, e.x, e.y, e.z); cyl(s, M.steel, 0.01, 0.14, f.x, 2.275, f.z - 0.005);
    return { cam: [1.8, 1.5, 4.5], at: [0.06, 1.24, 0.2], fov: 33 };
  },
  async "three-wing-revolving-door"(s, M) {
    await room(s, M, 3.3, 2.8); const R = 1.6, h = 2.45, gl = glass(), met = M.bronze;
    const arc = (a0, a1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 48, 1, true, a0, a1 - a0), gl); m.position.y = h / 2 + 0.02; s.add(m); for (const a of [a0, (a0 + a1) / 2, a1]) { const p = box(s, met, 0.05, h, 0.06, Math.sin(a) * R, h / 2 + 0.02, Math.cos(a) * R, { bevel: 0.004 }); p.rotation.y = a; } for (const y of [0.05, h - 0.02]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.03, 12, 60, a1 - a0), met); t.rotation.set(-Math.PI / 2, 0, a0 - Math.PI / 2); t.position.y = y; s.add(t); } };
    arc(0.62, Math.PI - 0.62); arc(Math.PI + 0.62, Math.PI * 2 - 0.62);
    cyl(s, met, R + 0.06, 0.42, 0, h + 0.23, 0, "y", 128); cyl(s, M.black, R + 0.064, 0.012, 0, h + 0.05, 0, "y", 128); cyl(s, glow(0xffe0bd, 13), 0.2, 0.006, 0.62, h + 0.016, 0.5, "y", 48); cyl(s, glow(0xffe0bd, 13), 0.2, 0.006, -0.62, h + 0.016, 0.5, "y", 48);
    cyl(s, M.anod, R + 0.05, 0.016, 0, 0.004, 0, "y", 128); cyl(s, M.rubber, R - 0.05, 0.018, 0, 0.005, 0, "y", 128);
    cyl(s, met, 0.05, h, 0, h / 2 + 0.02, 0);
    for (let i = 0; i < 3; i++) { const p = new THREE.Group(), l = leaf(R - 0.12, h - 0.08, met, gl); l.position.x = (R - 0.12) / 2 + 0.05; p.add(l); cyl(p, M.steel, 0.013, 0.8, R - 0.28, 1.08, 0.07); p.rotation.y = 0.5 + i * 2.0944; p.position.y = 0.03; s.add(p); }
    return { cam: [-2.5, 1.6, 7.6], at: [0, 1.4, 0], fov: 32 };
  },
  async "high-speed-roll-door"(s, M) {
    await room(s, M, 3.5, 3.4, { wall: 0xb9b8b2, back: 0xb5b3aa, warm: 0xfff0dc, lit: 22 });
    const cur = phys({ color: 0x5d7460, roughness: 0.55, sheen: 0.3 }), w = 3.4;
    for (const k of [-1, 1]) { box(s, M.anod, 0.16, 3.45, 0.2, k * (w / 2 + 0.05), 1.725, 0.1, { bevel: 0.006 }); box(s, M.black, 0.02, 3.3, 0.06, k * (w / 2 - 0.035), 1.7, 0.1); for (const y of [0.35, 0.7, 1.05]) box(s, phys({ color: 0x0a0a0a, roughness: 0.1 }), 0.03, 0.1, 0.01, k * (w / 2 + 0.05), y, 0.203, { bevel: 0.003 }); }
    box(s, M.anod, w + 0.5, 0.52, 0.5, 0, 3.62, 0.25, { bevel: 0.03 }); box(s, M.black, 0.36, 0.3, 0.32, w / 2 + 0.46, 3.62, 0.25, { bevel: 0.02 });
    const y0 = 1.25; let y = y0 + 0.08; // curtain, 1.25 m clear below
    box(s, cur, w - 0.05, 0.62, 0.006, 0, y + 0.31, 0.1); const vis = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.5, 0.46), glass({ roughness: 0.08, color: 0xe6efe8 })); vis.position.set(0, y + 0.62 + 0.23, 0.1); s.add(vis); for (const k of [-1, 1]) box(s, cur, 0.23, 0.46, 0.006, k * (w / 2 - 0.14), y + 0.85, 0.1); box(s, cur, w - 0.05, 1.1, 0.006, 0, y + 1.08 + 0.55, 0.1);
    for (const yy of [y + 0.6, y + 1.1, y + 1.62]) box(s, M.anod, w - 0.04, 0.035, 0.026, 0, yy, 0.1, { bevel: 0.006 }); box(s, M.rubber, w - 0.04, 0.09, 0.05, 0, y0 + 0.04, 0.1, { bevel: 0.015 });
    const yl = phys({ color: 0xd2a13a, roughness: 0.6 }); for (const k of [-1, 1]) { cyl(s, yl, 0.06, 1.0, k * 2.15, 0.5, 0.75, "y", 48); cyl(s, M.black, 0.0605, 0.1, k * 2.15, 0.75, 0.75, "y", 48); }
    return { cam: [3.0, 1.7, 8.6], at: [0.1, 1.83, 0], fov: 33 };
  },
  async "sliding-door-operator"(s, M) {
    await ground(s); const g = driveUnit(M, { len: 1.7, cover: 1, sensor: false }); g.position.set(0, 0.095, 0); g.scale.setScalar(1); s.add(g);
    for (const x of [-0.62, 0.62]) box(s, phys({ color: 0x2a2c2a, roughness: 0.5 }), 0.05, 0.09, 0.14, x, 0.045, 0, { bevel: 0.004 });
    soft(s, 1.6, 0.8, 11, [-1.1, 1.5, 1.2], [0, 0.15, 0]); soft(s, 0.3, 1.2, 10, [1.7, 0.7, 0.5], [0, 0.15, 0], 0xe6eeff);
    return { cam: [-0.8, 0.52, 2.0], at: [-0.03, 0.15, 0], fov: 35, exposure: 0.98 };
  },
  async "swing-door-operator"(s, M) {
    await ground(s); const g = new THREE.Group(); box(g, M.anod, 0.7, 0.085, 0.12, 0, 0.13, 0, { bevel: 0.012 }); for (const k of [-1, 1]) box(g, M.black, 0.014, 0.088, 0.123, k * 0.35, 0.13, 0, { bevel: 0.01 });
    box(g, M.black, 0.7, 0.002, 0.1205, 0, 0.102, 0); cyl(g, glow(0x9dff8a, 8), 0.003, 0.002, 0.3, 0.13, 0.0605, "z", 20);
    box(g, phys({ color: 0x1d1f1e, roughness: 0.5 }), 0.12, 0.086, 0.1, -0.24, 0.043, -0.005, { bevel: 0.004 }); box(g, phys({ color: 0x1d1f1e, roughness: 0.5 }), 0.12, 0.086, 0.1, 0.24, 0.043, -0.005, { bevel: 0.004 });
    cyl(g, M.steel, 0.016, 0.028, 0.04, 0.078, 0.02); const a1 = box(g, M.steel, 0.3, 0.011, 0.03, 0.12, 0.064, 0.137, { bevel: 0.004 }); a1.rotation.y = -0.98; cyl(g, M.steel, 0.013, 0.034, 0.2, 0.058, 0.255); const a2 = box(g, M.steel, 0.27, 0.011, 0.026, 0.085, 0.046, 0.318, { bevel: 0.004 }); a2.rotation.y = 0.5; box(g, M.steel, 0.07, 0.04, 0.03, -0.03, 0.03, 0.384, { bevel: 0.005 });
    s.add(g); soft(s, 1.2, 0.7, 9, [-0.9, 1.2, 1], [0, 0.1, 0]); soft(s, 0.25, 1, 9, [1.3, 0.6, 0.3], [0, 0.1, 0], 0xe6eeff);
    return { cam: [-0.55, 0.4, 0.98], at: [0.0, 0.085, 0.08], fov: 37 };
  },
  async "radar-motion-sensor"(s, M) {
    await ground(s); const r = radar(M); r.position.set(0, 0.031, 0); r.rotation.y = 0.0; s.add(r); soft(s, 0.5, 0.25, 12, [-0.3, 0.55, 0.3], [0, 0.03, 0]); soft(s, 0.08, 0.5, 14, [0.5, 0.25, 0.1], [0, 0.03, 0], 0xe6eeff);
    return { cam: [-0.2, 0.14, 0.38], at: [0, 0.028, 0], fov: 35 };
  },
  async "presence-safety-sensor"(s, M) {
    await ground(s); const g = new THREE.Group(); box(g, M.anod, 0.34, 0.034, 0.03, 0, 0.017, 0, { bevel: 0.006 }); box(g, phys({ color: 0x040404, roughness: 0.05, clearcoat: 1 }), 0.3, 0.02, 0.006, 0, 0.018, 0.0135, { bevel: 0.0025 }); for (let i = 0; i < 12; i++) cyl(g, phys({ color: 0x25120f, roughness: 0.12 }), 0.004, 0.002, -0.125 + i * 0.0228, 0.018, 0.0166, "z", 24); box(g, glow(0xff7a5c, 8), 0.005, 0.002, 0.001, 0.146, 0.018, 0.0167); for (const k of [-1, 1]) box(g, M.black, 0.006, 0.035, 0.031, k * 0.17, 0.017, 0, { bevel: 0.006 });
    g.rotation.y = 0.12; s.add(g); soft(s, 0.5, 0.25, 12, [-0.3, 0.5, 0.3], [0, 0.03, 0]); soft(s, 0.08, 0.5, 12, [0.5, 0.25, 0.1], [0, 0.03, 0], 0xe6eeff);
    return { cam: [-0.22, 0.15, 0.42], at: [0, 0.018, 0], fov: 37 };
  },
  async "safety-light-beam"(s, M) {
    await ground(s); for (const [x, z, r] of [[-0.06, 0.02, 0.35], [0.065, -0.05, -0.3]]) { const g = new THREE.Group(); cyl(g, M.steel, 0.013, 0.008, 0, 0.024, 0.026, "z", 64); cyl(g, M.black, 0.0105, 0.05, 0, 0.024, 0, "z", 64); cyl(g, phys({ color: 0x1b0806, roughness: 0.03, clearcoat: 1 }), 0.0082, 0.002, 0, 0.024, 0.0302, "z", 48); for (let i = 0; i < 8; i++) cyl(g, M.black, 0.0113, 0.0014, 0, 0.024, 0.016 - i * 0.004, "z", 48); cyl(g, M.steel, 0.0165, 0.006, 0, 0.024, 0.012, "z", 6); box(g, M.anod, 0.05, 0.004, 0.034, 0, 0.002, 0.006, { bevel: 0.001 }); box(g, M.anod, 0.05, 0.046, 0.003, 0, 0.024, 0.0075, { bevel: 0.001 }).visible = true;
      const c = new THREE.CatmullRomCurve3([[0, 0.024, -0.024], [0, 0.022, -0.06], [0.03, 0.004, -0.11], [0.12 * Math.sign(x), 0.004, -0.2], [0.3 * Math.sign(x), 0.004, -0.26]].map(V)); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, 0.0028, 12), M.black)); g.position.set(x, 0, z); g.rotation.y = r; s.add(g); }
    soft(s, 0.4, 0.2, 13, [-0.25, 0.4, 0.2], [0, 0.02, 0]); soft(s, 0.06, 0.4, 12, [0.4, 0.2, 0.1], [0, 0.02, 0], 0xe6eeff);
    return { cam: [-0.07, 0.09, 0.25], at: [0.004, 0.022, -0.01], fov: 37 };
  },
  async "key-switch"(s, M) {
    await ground(s); await desk(s, M, { w: 0.3 }); const g = new THREE.Group(), br = phys({ color: 0xc6c7c3, metalness: 1, roughness: 0.34 });
    box(g, br, 0.085, 0.085, 0.01, 0, 0, 0.005, { bevel: 0.004 }); cyl(g, M.steel, 0.019, 0.008, 0, 0.004, 0.013, "z", 64); cyl(g, M.brass, 0.0135, 0.0085, 0, 0.004, 0.0135, "z", 64);
    box(g, M.steel, 0.0022, 0.009, 0.03, 0, 0.004, 0.03, { bevel: 0.0005 }); const bow = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0035, 16, 48), M.steel); bow.rotation.y = Math.PI / 2; bow.position.set(0, 0.004, 0.056); bow.scale.set(1, 1, 0.5); g.add(bow);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0011, 10, 48), M.steel); ring.position.set(0, -0.018, 0.058); g.add(ring);
    for (const [x, y] of [[-1, 1], [1, -1]]) { cyl(g, M.steel, 0.0034, 0.002, x * 0.034, y * 0.034, 0.0105, "z", 32); } cyl(g, glow(0x9dff8a, 7), 0.0018, 0.001, 0.0, 0.031, 0.0105, "z", 20);
    g.position.set(0, 0.2, 0); s.add(g); soft(s, 0.5, 0.4, 9, [-0.4, 0.6, 0.45], [0, 0.18, 0]); soft(s, 0.08, 0.5, 9, [0.5, 0.3, 0.25], [0, 0.18, 0], 0xe6eeff);
    return { cam: [-0.17, 0.235, 0.33], at: [0, 0.197, 0.01], fov: 25 };
  },
  async "program-selector"(s, M) {
    await ground(s); await desk(s, M, { w: 0.3 }); const g = new THREE.Group(); box(g, M.black, 0.085, 0.085, 0.011, 0, 0, 0.0055, { bevel: 0.005 }); box(g, phys({ color: 0x08090a, roughness: 0.1, clearcoat: 1 }), 0.072, 0.072, 0.002, 0, 0, 0.0112, { bevel: 0.0009 });
    cyl(g, M.anod, 0.0175, 0.012, 0, 0, 0.018, "z", 96); for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832; const t = box(g, M.anod, 0.0011, 0.0011, 0.01, Math.cos(a) * 0.0176, Math.sin(a) * 0.0176, 0.018); t.rotation.z = a; } const mk = box(g, glow(0xf6efe4, 3), 0.0016, 0.008, 0.0004, 0.0078, 0.0078, 0.0241); mk.rotation.z = -Math.PI / 4;
    for (let i = 0; i < 5; i++) { const a = Math.PI * (0.25 + (i - 2) * -0.25) + Math.PI / 4; const on = i === 3; cyl(g, glow(on ? 0x9dff8a : 0xcfd0cc, on ? 8 : 0.5), on ? 0.0026 : 0.0019, 0.0006, Math.cos(a) * 0.0268, Math.sin(a) * 0.0268, 0.0124, "z", 24); }
    g.position.set(0, 0.2, 0); s.add(g); soft(s, 0.5, 0.4, 9, [-0.4, 0.6, 0.45], [0, 0.18, 0]); soft(s, 0.08, 0.5, 9, [0.5, 0.3, 0.25], [0, 0.18, 0], 0xe6eeff);
    return { cam: [0.17, 0.235, 0.33], at: [0, 0.197, 0.01], fov: 25 };
  },
};

/** The technology shot: one slow tracking move along an opened drive unit, stopping at each system. */
async function tech(scene) {
  const M = metals(); scene.background = new THREE.Color(0x0b0d0c); scene.environmentIntensity = 0.16;
  M.anod = phys({ color: 0x9c9d99, metalness: 1, roughness: 0.33 });
  const g = driveUnit(M, { len: 2.4, cover: 1, sensor: true }); scene.add(g); const { mx, kx } = g.userData;
  const gl = glass();
  for (const k of [-1, 1]) { const l = leaf(0.62, 2.1, M.bronze, gl, { stile: 0.045, rail: 0.06 }); l.position.set(k * 0.318, -2.15, 0.002); scene.add(l); }
  // Frame posts with the light-beam heads and an access reader on the right jamb.
  const st = await scan("brushed_concrete", { m: 1.6, filter: "brightness(.62) saturate(.4)", rough: 0.8, normal: 0.5 });
  for (const k of [-1, 1]) { box(scene, M.bronze, 0.06, 2.15, 0.1, k * 0.72, -1.085, 0.0, { bevel: 0.004 }); box(scene, st, 1.6, 2.6, 0.1, k * 1.552, -1.31, -0.03); }
  const bx = -0.69, yb = -0.62; for (const k of [-1, 1]) { const x = k * 0.69; cyl(scene, M.steel, 0.012, 0.008, x + -k * 0.004, yb, 0.03, "x", 48); cyl(scene, glow(0xff5a3c, 10), 0.005, 0.0086, x + -k * 0.0045, yb, 0.03, "x", 32); }
  const rd = new THREE.Group(); box(rd, M.black, 0.075, 0.12, 0.018, 0, 0, 0.009, { bevel: 0.007 }); box(rd, phys({ color: 0x050606, roughness: 0.07, clearcoat: 1 }), 0.066, 0.11, 0.002, 0, 0, 0.0182, { bevel: 0.0009 }); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.008 + i * 0.006, 0.0008, 8, 40, 1.5), glow(0xdfe6dc, 4)); t.position.set(-0.006, -0.004, 0.0194); t.rotation.z = -0.75; rd.add(t); } box(rd, glow(0x9dff8a, 12), 0.03, 0.002, 0.001, 0, 0.042, 0.0194);
  rd.position.set(0.93, -0.62, 0.02); scene.add(rd);
  soft(scene, 2.2, 0.5, 12, [-0.5, 1.1, 0.9], [0, 0.05, 0], 0xffe9d2); soft(scene, 1.6, 0.12, 22, [0.6, 0.5, -0.5], [0, 0.1, 0], 0xdfe9ff); soft(scene, 0.8, 0.8, 5, [1.6, -0.3, 1.2], [0.6, -0.5, 0], 0xffe9d2);
  const oak = await scan("oak_veneer_01", { m: 1.6, filter: "saturate(.8) brightness(.8)", rough: 0.9 });
  box(scene, phys({ color: 0x14110d, roughness: 0.9 }), 14, 8, 0.1, 0, 0, -2.6);
  for (let i = 0; i < 70; i++) box(scene, oak, 0.07, 6, 0.06, -4.2 + i * 0.12, 0, -2.5, { bevel: 0.003, shift: i * 0.31 });
  box(scene, glow(0xffd3a6, 9), 9, 0.02, 0.03, 0, 0.95, -2.36); box(scene, glow(0xffd3a6, 7), 9, 0.02, 0.03, 0, -2.3, -2.36);
  soft(scene, 0.9, 0.5, 13, [mx - 0.5, 0.55, 0.85], [mx, 0.08, 0], 0xfff1e2); soft(scene, 0.5, 0.7, 9, [-1.3, -0.5, 0.8], [-0.66, -0.6, 0], 0xffe9d2);
  // station: camera position, look-at. Order follows the copy.
  const K = [
    [[-0.5, 0.2, 1.75], [-0.12, -0.04, 0]],
    [[-0.42, -0.28, 0.62], [-0.1, -0.16, 0]],           // glass and profiles
    [[mx + 0.02, 0.24, 0.5], [mx + 0.035, 0.085, 0]],      // motor
    [[kx - 0.2, 0.24, 0.42], [kx - 0.045, 0.125, 0]],       // controller
    [[-0.17, -0.02, 0.46], [-0.02, -0.045, 0.04]],       // radar
    [[-0.42, -0.5, 0.42], [-0.66, -0.615, 0.02]],        // beam
    [[0.72, -0.52, 0.5], [0.885, -0.61, 0.02]],          // access reader
  ];
  const camera = new PhysicalCamera(36, 16 / 9, 0.01, 50); camera.fStop = 5.6;
  const ez = (x) => x * x * x * (x * (x * 6 - 15) + 10);
  return { scene, camera, exposure: 1.15, pose(t, aspect) {
    const u = t * (K.length - 1), i = Math.min(K.length - 2, Math.floor(u)), f = ez(u - i), pull = Math.sin((u - i) * Math.PI) * 0.16 * (i > 0 ? 1 : 0);
    const P = V(K[i][0]).lerp(V(K[i + 1][0]), f), A = V(K[i][1]).lerp(V(K[i + 1][1]), f); P.z += pull; if (aspect < 1.2) P.sub(A).multiplyScalar(1.12).add(A);
    camera.focusDistance = P.distanceTo(A) - 0.02; if (aspect > 1.2) camera.setViewOffset(1000, 1000, -155, 0, 1000, 1000); else camera.clearViewOffset(); camera.aspect = aspect; camera.position.copy(P); camera.lookAt(A); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
  } };
}

export const names = Object.keys(B);
export async function build(name) {
  const scene = await base();
  if (name === "tech") return tech(scene);
  const c = await B[name](scene, metals());
  const dist = V(c.cam).distanceTo(V(c.at));
  const camera = dist < 3 ? new PhysicalCamera(c.fov, 4 / 3, 0.01, 60) : new THREE.PerspectiveCamera(c.fov, 4 / 3, 0.01, 60);
  if (dist < 3) { camera.fStop = dist < 1 ? 11 : 8; camera.focusDistance = dist - (dist < 1 ? 0.012 : 0.05); }
  return { scene, camera, exposure: c.exposure ?? 0.92, pose(_, aspect) { camera.aspect = aspect; if (aspect < 1) camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov / 2)) * 1.22)); camera.position.set(...c.cam); camera.lookAt(...c.at); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true); } };
}
