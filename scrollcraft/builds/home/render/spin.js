// The turntable: freestanding versions of one product per family, finished on every side.
// One loop = one full turn plus one full working cycle, so first and last frame meet.
import * as THREE from "three/webgpu";
import { box, cyl, scan, phys, glow, glass, hdri, metals, leaf } from "./kit.js";
import { driveUnit, radar } from "./operator.js";
import { CYCLES, seconds, at } from "./cycles.js";

const dots = (g, lw, n = 13) => { const m = phys({ color: 0xe9ece8, roughness: 0.7 }); for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) box(g, m, 0.026, 0.026, 0.008, -lw / 2 + 0.12 + i * ((lw - 0.24) / (n - 1)), r ? 1.5 : 0.95, 0); };
const both = (g, M, y, z) => { for (const s of [1, -1]) { const r = radar(M); r.position.set(0, y, s * z); if (s < 0) r.rotation.y = Math.PI; g.add(r); } };
const portal = (g, met, M, w, h, { d = 0.2, t = 0.07, head = 0.2 } = {}) => {
  for (const k of [-1, 1]) box(g, met, t, h + head, d, k * (w / 2 + t / 2), (h + head) / 2, 0, { bevel: 0.006 });
  box(g, met, w + 0.002, head, d + 0.03, 0, h + head / 2, 0, { bevel: 0.008 }); box(g, M.black, w, 0.006, d + 0.034, 0, h + 0.02, 0);
  box(g, M.anod, w, 0.012, d, 0, 0.006, 0, { bevel: 0.003 }); both(g, M, h + head * 0.42, d / 2 + 0.036);
};

/** Each returns { move(k) } with k from 0 (shut) to 1 (open), and the framing height. */
export const B = {
  sliding(g, M) {
    const w = 3.3, h = 2.35, gl = glass(), lw = w / 4 + 0.03; portal(g, M.bronze, M, w, h); const L = [];
    for (const k of [-1, 1]) { const f = leaf(lw, h, M.bronze, gl); f.position.set(k * w * 0.375, 0.01, -0.045); g.add(f); const l = leaf(lw, h, M.bronze, gl); dots(l, lw, 11); l.position.set(0, 0.014, 0.04); g.add(l); L.push([l, k]); }
    return { h: 2.55, w, move: (o) => L.forEach(([l, k]) => (l.position.x = k * (lw / 2 + 0.003 + o * (w / 4 - 0.03)))) };
  },
  telescopic(g, M) {
    const w = 3.9, h = 2.35, gl = glass(), lw = w / 6 + 0.04, met = phys({ color: 0x2a2c2c, metalness: 0.85, roughness: 0.3 }); portal(g, met, M, w, h, { d: 0.28 }); const L = [];
    for (const k of [-1, 1]) [[-0.08, 0], [0, 1], [0.08, 2]].forEach(([z, n]) => { const l = leaf(lw, h, met, gl, { stile: 0.045 }); if (n) dots(l, lw, 9); l.position.set(k * (w / 2 - lw / 2), 0.012, z); g.add(l); L.push([l, k, n]); });
    return { h: 2.55, w, move: (o) => L.forEach(([l, k, n]) => (l.position.x = k * (w / 2 - lw / 2 - n * (w / 6 - 0.005) * (1 - o * 0.94)))) };
  },
  hermetic(g, M) {
    const cl = phys({ color: 0xd9dedb, roughness: 0.42 }), st = phys({ color: 0xc9cdca, metalness: 1, roughness: 0.34 }), H = 2.62;
    for (const [w, h, x, y] of [[0.95, H, -1.075, H / 2], [1.05, H, 1.025, H / 2], [1.1, H - 2.15, -0.05, 2.15 + (H - 2.15) / 2]]) box(g, cl, w, h, 0.1, x, y, 0, { bevel: 0.004 });
    for (const x of [-0.6, 0.5]) box(g, st, 0.04, 2.17, 0.13, x, 1.085, 0, { bevel: 0.004 }); box(g, st, 1.14, 0.04, 0.13, -0.05, 2.17, 0, { bevel: 0.004 });
    const d = new THREE.Group(), W = 1.26; for (const [w, h, x, y] of [[W, 0.72, 0, 0.36], [W, 0.7, 0, 1.87], [0.38, 0.8, -0.44, 1.12], [0.38, 0.8, 0.44, 1.12]]) box(d, st, w, h, 0.055, x, y, 0);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.8), glass()); gp.position.set(0, 1.12, 0); d.add(gp); for (const [w, h, x, y] of [[0.54, 0.02, 0, 0.72], [0.54, 0.02, 0, 1.52], [0.02, 0.82, -0.26, 1.12], [0.02, 0.82, 0.26, 1.12]]) box(d, M.steel, w, h, 0.064, x, y, 0, { bevel: 0.003 });
    cyl(d, M.steel, 0.017, 0.9, -0.53, 1.12, 0.085); for (const y of [0.76, 1.48]) cyl(d, M.steel, 0.009, 0.06, -0.53, y, 0.055, "z"); d.position.set(0, 0.012, 0.11); g.add(d);
    box(g, st, 2.5, 0.2, 0.17, 0.25, 2.36, 0.135, { bevel: 0.012 }); for (const z of [0.056, -0.056]) { box(g, M.black, 0.09, 0.14, 0.014, -1.05, 1.15, z, { bevel: 0.006 }); cyl(g, glow(0x8fffa6, 8), 0.012, 0.016, -1.05, 1.18, z, "z", 32); }
    // A hermetic leaf first comes away from its seal, then slides; closing, it slides back and presses home.
    const press = (o) => Math.min(1, o / 0.12), slide = (o) => Math.max(0, (o - 0.12) / 0.88);
    return { h: 2.62, w: 3.1, move: (o) => { d.position.z = 0.11 + 0.035 * press(o); d.position.x = -0.05 + slide(o) * 0.94; } };
  },
  swing(g, M) {
    const met = M.bronze, W = 1.16; for (const k of [-1, 1]) box(g, met, 0.07, 2.36, 0.16, k * (W / 2 + 0.035), 1.18, 0, { bevel: 0.005 }); box(g, met, W + 0.14, 0.07, 0.16, 0, 2.325, 0, { bevel: 0.005 }); box(g, M.anod, W, 0.012, 0.16, 0, 0.006, 0);
    const side = leaf(0.62, 2.36, met, glass(), { stile: 0.06 }); side.position.set(W / 2 + 0.07 + 0.31, 0, 0); g.add(side);
    const p = new THREE.Group(), l = leaf(W - 0.01, 2.26, met, glass(), { stile: 0.095, rail: 0.1 }); l.position.x = W / 2; p.add(l); for (const z of [0.08, -0.08]) { cyl(p, M.steel, 0.015, 0.8, W - 0.12, 1.08, z); for (const y of [0.76, 1.4]) cyl(p, M.steel, 0.008, 0.06, W - 0.12, y, z * 0.65, "z"); }
    p.position.set(-W / 2, 0.014, 0); g.add(p);
    const op = new THREE.Group(); box(op, M.anod, 0.78, 0.095, 0.13, 0, 0, 0, { bevel: 0.01 }); for (const k of [-1, 1]) box(op, M.black, 0.012, 0.097, 0.132, k * 0.39, 0, 0, { bevel: 0.01 }); op.position.set(-0.12, 2.42, 0.02); g.add(op); box(g, met, W + 0.76, 0.07, 0.16, 0.31, 2.325, 0, { bevel: 0.005 });
    return { h: 2.5, w: 2.1, cx: 0.31, move: (o) => (p.rotation.y = -o * 1.35) };
  },
  revolving(g, M) {
    const R = 1.45, h = 2.35, gl = glass(), met = M.bronze;
    const arc = (a0, a1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 48, 1, true, a0, a1 - a0), gl); m.position.y = h / 2 + 0.02; g.add(m); for (const a of [a0, (a0 + a1) / 2, a1]) { const p = box(g, met, 0.05, h, 0.06, Math.sin(a) * R, h / 2 + 0.02, Math.cos(a) * R, { bevel: 0.004 }); p.rotation.y = a; } };
    arc(0.62, Math.PI - 0.62); arc(Math.PI + 0.62, Math.PI * 2 - 0.62);
    cyl(g, met, R + 0.06, 0.36, 0, h + 0.2, 0, "y", 128); cyl(g, M.black, R + 0.064, 0.012, 0, h + 0.05, 0, "y", 128); for (const k of [-1, 1]) cyl(g, glow(0xffe0bd, 16), 0.16, 0.006, 0.6 * k, h + 0.016, 0.45 * k, "y", 48);
    cyl(g, M.anod, R + 0.05, 0.016, 0, 0.008, 0, "y", 128); cyl(g, M.rubber, R - 0.05, 0.018, 0, 0.009, 0, "y", 128); cyl(g, met, 0.05, h, 0, h / 2 + 0.02, 0);
    const c = new THREE.Group(); for (let i = 0; i < 3; i++) { const p = new THREE.Group(), l = leaf(R - 0.12, h - 0.08, met, gl); l.position.x = (R - 0.12) / 2 + 0.05; p.add(l); cyl(p, M.steel, 0.013, 0.8, R - 0.28, 1.08, 0.07); p.rotation.y = 0.5 + i * 2.0944; p.position.y = 0.03; c.add(p); } g.add(c);
    return { h: 2.75, w: 2.95, move: (_o, t) => (c.rotation.y = t * 2.0944 * 2) };
  },
  industrial(g, M) {
    const w = 2.9, top = 2.75, cur = phys({ color: 0x5f7a63, roughness: 0.5, sheen: 0.3 }), S = [];
    for (const k of [-1, 1]) { box(g, M.anod, 0.16, top + 0.1, 0.22, k * (w / 2 + 0.05), (top + 0.1) / 2, 0, { bevel: 0.006 }); for (const z of [1, -1]) for (const y of [0.35, 0.7, 1.05]) box(g, M.black, 0.03, 0.1, 0.01, k * (w / 2 + 0.05), y, z * 0.113, { bevel: 0.003 }); box(g, phys({ color: 0xd2a13a, roughness: 0.6 }), 0.165, 0.3, 0.225, k * (w / 2 + 0.05), 0.16, 0, { bevel: 0.006 }); }
    box(g, M.anod, w + 0.5, 0.5, 0.5, 0, top + 0.3, 0, { bevel: 0.03 }); box(g, M.black, 0.3, 0.28, 0.3, w / 2 + 0.4, top + 0.3, 0, { bevel: 0.02 });
    const n = 22, sh = top / n; for (let i = 0; i < n; i++) { const s = new THREE.Group(), win = i >= 10 && i <= 13; if (win) { box(s, cur, 0.26, sh + 0.001, 0.012, -w / 2 + 0.15, 0, 0); box(s, cur, 0.26, sh + 0.001, 0.012, w / 2 - 0.15, 0, 0); const v = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.54, sh), glass({ roughness: 0.06, color: 0xe6efe8 })); s.add(v); } else box(s, cur, w - 0.04, sh + 0.001, 0.012, 0, 0, 0); if (i % 5 === 4 || i === 9) box(s, M.anod, w - 0.04, 0.034, 0.03, 0, 0, 0, { bevel: 0.006 }); if (!i) box(s, M.rubber, w - 0.04, 0.09, 0.055, 0, -sh / 2 + 0.045, 0, { bevel: 0.015 }); g.add(s); S.push([s, sh * (i + 0.5)]); }
    return { h: 3.3, w: w + 0.6, move: (o) => S.forEach(([s, y]) => (s.position.y = Math.min(top + 0.28, y + o * 2.3))) };
  },
  "single-leaf-sliding-door"(g, M) {
    const w = 2.5, h = 2.34, gl = glass(); portal(g, M.anod, M, w, h); const f = leaf(w / 2 + 0.03, h, M.anod, gl); f.position.set(w / 4, 0.01, -0.045); g.add(f);
    const l = leaf(w / 2 + 0.04, h, M.anod, gl); dots(l, w / 2, 9); l.position.set(-w / 4, 0.014, 0.04); g.add(l);
    return { h: 2.55, w, move: (o) => (l.position.x = -w / 4 + o * (w / 2 - 0.06)) };
  },
  "swing-door-operator"(g, M) {
    const G = new THREE.Group(); box(G, M.anod, 0.7, 0.085, 0.12, 0, 0, 0, { bevel: 0.012 }); for (const k of [-1, 1]) box(G, M.black, 0.014, 0.088, 0.123, k * 0.35, 0, 0, { bevel: 0.01 });
    box(G, M.black, 0.7, 0.002, 0.1205, 0, -0.028, 0); cyl(G, glow(0x9dff8a, 8), 0.003, 0.002, 0.3, 0, 0.0605, "z", 20);
    const arm = new THREE.Group(); arm.position.set(0.04, -0.05, 0.02); G.add(arm); cyl(arm, M.steel, 0.016, 0.028, 0, 0, 0); const a1 = box(arm, M.steel, 0.3, 0.011, 0.03, 0.14, -0.014, 0, { bevel: 0.004 }); cyl(arm, M.steel, 0.013, 0.034, 0.28, -0.02, 0);
    const a2 = new THREE.Group(); a2.position.set(0.28, -0.03, 0); arm.add(a2); box(a2, M.steel, 0.27, 0.011, 0.026, 0.13, 0, 0, { bevel: 0.004 }); box(a2, M.steel, 0.07, 0.04, 0.03, 0.26, -0.01, 0, { bevel: 0.005 });
    G.position.set(0, 1.12, 0.16); G.scale.setScalar(2.6); g.add(G); box(g, phys({ color: 0x8f8a80, roughness: 0.8 }), 2.0, 1.45, 0.08, 0, 0.725, -0.04, { bevel: 0.01 });
    return { h: 1.7, w: 2.6, eye: 1.6, move: (o) => { arm.rotation.y = -0.2 - o * 1.1; a2.rotation.y = 0.3 + o * 1.6; } };
  },
  "presence-safety-sensor"(g, M) {
    const G = new THREE.Group(); box(G, M.anod, 0.34, 0.034, 0.03, 0, 0, 0, { bevel: 0.006 }); box(G, phys({ color: 0x040404, roughness: 0.05, clearcoat: 1 }), 0.3, 0.02, 0.006, 0, 0.001, 0.0135, { bevel: 0.0025 });
    const em = phys({ color: 0x25120f, roughness: 0.12, emissive: 0xff3a1c, emissiveIntensity: 0 }); for (let i = 0; i < 12; i++) cyl(G, em, 0.004, 0.002, -0.125 + i * 0.0228, 0.001, 0.0166, "z", 24); const led = glow(0xff7a5c, 0); box(G, led, 0.005, 0.002, 0.001, 0.146, 0.001, 0.0167); for (const k of [-1, 1]) box(G, M.black, 0.006, 0.035, 0.031, k * 0.17, 0, 0, { bevel: 0.006 });
    cyl(G, M.steel, 0.004, 0.06, 0, -0.045, -0.006); cyl(G, M.black, 0.03, 0.004, 0, -0.075, -0.006); G.scale.setScalar(8); G.position.y = 0.62; g.add(G); return { h: 1.05, w: 3, eye: 1.4, move: (o) => { led.emissiveIntensity = o * 120; em.emissiveIntensity = o * 0.8; } };
  },
  "safety-light-beam"(g, M) {
    for (const [x, r] of [[-0.75, 0.25], [0.75, -0.25 + Math.PI]]) { const G = new THREE.Group(); cyl(G, M.steel, 0.013, 0.008, 0, 0.024, 0.026, "z", 64); cyl(G, M.black, 0.0105, 0.05, 0, 0.024, 0, "z", 64); cyl(G, glow(0xff4a30, 6), 0.0082, 0.002, 0, 0.024, 0.0302, "z", 48);
      for (let i = 0; i < 8; i++) cyl(G, M.black, 0.0113, 0.0014, 0, 0.024, 0.016 - i * 0.004, "z", 48); cyl(G, M.steel, 0.0165, 0.006, 0, 0.024, 0.012, "z", 6); box(G, M.anod, 0.05, 0.004, 0.034, 0, 0.002, 0.006, { bevel: 0.001 }); box(G, M.anod, 0.05, 0.046, 0.003, 0, 0.024, 0.0075, { bevel: 0.001 });
      G.scale.setScalar(14); G.position.set(x, 0.32, 0); G.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(G); box(g, phys({ color: 0x2a2c2a, roughness: 0.5 }), 0.18, 0.32, 0.18, x, 0.16, 0, { bevel: 0.01 }); }
    const beam = box(g, glow(0xff4a30, 3), 1.08, 0.004, 0.004, 0, 0.655, 0); return { h: 0.9, w: 2.3, eye: 1.3, move: (o) => (beam.scale.x = 0.02 + 0.98 * o) };
  },
  "key-switch"(g, M) {
    const G = new THREE.Group(), br = phys({ color: 0xc6c7c3, metalness: 1, roughness: 0.34 }); box(G, br, 0.085, 0.085, 0.01, 0, 0, 0.005, { bevel: 0.004 }); cyl(G, M.steel, 0.019, 0.008, 0, 0.004, 0.013, "z", 64); const key = new THREE.Group(); key.position.set(0, 0.004, 0.0135); G.add(key);
    cyl(key, M.brass, 0.0135, 0.0085, 0, 0, 0, "z", 64); box(key, M.steel, 0.0022, 0.009, 0.03, 0, 0, 0.0165, { bevel: 0.0005 }); const bow = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0035, 16, 48), M.steel); bow.rotation.y = Math.PI / 2; bow.position.set(0, 0, 0.0425); bow.scale.set(1, 1, 0.5); key.add(bow);
    for (const [x, y] of [[-1, 1], [1, -1]]) cyl(G, M.steel, 0.0034, 0.002, x * 0.034, y * 0.034, 0.0105, "z", 32); const led = phys({ color: 0x000000, emissive: 0x9dff8a, emissiveIntensity: 0 }); cyl(G, led, 0.0018, 0.001, 0, 0.031, 0.0105, "z", 20);
    G.scale.setScalar(10); G.position.y = 1.0; g.add(G); const st = phys({ color: 0x8f8a80, roughness: 0.8 }); box(g, st, 0.95, 1.0, 0.06, 0, 0.5, -0.03, { bevel: 0.01 }); box(g, st, 0.95, 0.5, 0.06, 0, 1.25, -0.03, { bevel: 0.01 });
    return { h: 1.5, w: 2.4, eye: 1.5, move: (o) => { key.rotation.z = -o * Math.PI / 2; led.emissiveIntensity = o > 0.5 ? 9 : 0; } };
  },
  "program-selector"(g, M) {
    const G = new THREE.Group(); box(G, M.black, 0.085, 0.085, 0.011, 0, 0, 0.0055, { bevel: 0.005 }); box(G, phys({ color: 0x08090a, roughness: 0.1, clearcoat: 1 }), 0.072, 0.072, 0.002, 0, 0, 0.0112, { bevel: 0.0009 });
    const knob = new THREE.Group(); knob.position.z = 0.018; G.add(knob); cyl(knob, M.anod, 0.0175, 0.012, 0, 0, 0, "z", 96); for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832; const t = box(knob, M.anod, 0.0011, 0.0011, 0.01, Math.cos(a) * 0.0176, Math.sin(a) * 0.0176, 0); t.rotation.z = a; } const mk = box(knob, glow(0xf6efe4, 3), 0.0016, 0.008, 0.0004, 0, 0.0078, 0.0061);
    const L = []; for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i - 2) * 0.55; const m = phys({ color: 0x000000, emissive: 0x9dff8a, emissiveIntensity: 0.3 }); cyl(G, m, 0.0022, 0.0006, Math.cos(a) * 0.0268, Math.sin(a) * 0.0268, 0.0124, "z", 24); L.push([m, a]); }
    G.scale.setScalar(10); G.position.y = 1.0; g.add(G); const st = phys({ color: 0x8f8a80, roughness: 0.8 }); box(g, st, 0.95, 1.5, 0.06, 0, 0.75, -0.03, { bevel: 0.01 });
    return { h: 1.5, w: 2.4, eye: 1.5, move: (o) => { const k = Math.round(o * 4); knob.rotation.z = -(k - 2) * 0.55; L.forEach(([m], i) => (m.emissiveIntensity = i === 4 - k ? 9 : 0.3)); } };
  },
  /** For the cycle film: one sliding leaf hung from an open drive unit, its carriages running with it. */
  "operator-door"(g, M) {
    const w = 2.5, h = 2.34, gl = glass(), met = M.anod;
    for (const k of [-1, 1]) box(g, met, 0.07, h + 0.32, 0.16, k * (w / 2 + 0.035), (h + 0.32) / 2, -0.06, { bevel: 0.005 });
    box(g, met, w + 0.14, 0.3, 0.05, 0, h + 0.15, -0.06, { bevel: 0.004 });
    const f = leaf(w / 2 + 0.03, h, met, gl); f.position.set(w / 4, 0.01, -0.11); g.add(f);
    const lw = w / 2 + 0.08, l = leaf(lw, h, met, gl); dots(l, lw, 9); l.position.set(-w / 4 + 0.04, 0.014, 0.04); g.add(l);
    const u = driveUnit(M, { len: w, cover: 1, sensor: false, moving: true }); u.position.set(0, h + 0.05, 0.03); g.add(u);
    const car = u.userData.carriages; car.position.x = -0.4;
    return { h: 2.55, w, focus: { x: -0.35, y: 2.22, span: 1.95, rise: 0.45 }, move: (o) => { const dx = o * (w / 2 - 0.08); l.position.x = -w / 4 + 0.04 + dx; car.position.x = -0.4 + dx; } };
  },
  /** For the cycle film: the radar over a bi-parting entrance lights as it sees someone, then the leaves part. */
  "sensor-door"(g, M) {
    const P = B.sliding(g, M), leds = [];
    g.traverse((o) => o.userData.led && leds.push(o.userData.led));
    return { ...P, focus: { y: 2.12, span: 0.85, rise: -0.3 }, sense: (on) => leds.forEach((m) => (m.emissiveIntensity = on ? 70 : 0)) };
  },
  operators(g, M) {
    const G = new THREE.Group(), u = driveUnit(M, { len: 1.5, cover: 1, sensor: false }); u.position.y = 0.36; G.add(u);
    for (const x of [-0.5, 0.5]) { cyl(G, M.steel, 0.012, 0.37, x, 0.185, -0.03); cyl(G, M.black, 0.06, 0.012, x, 0.006, -0.03); } G.scale.setScalar(2.1); g.add(G); return { h: 1.15, w: 3.2, eye: 1.5, move() {} };
  },
  "access-sensors"(g, M) {
    const r = radar(M), G = new THREE.Group(); r.position.y = 0.075; G.add(r); cyl(G, M.steel, 0.004, 0.05, 0, 0.025, -0.012); cyl(G, M.black, 0.03, 0.004, 0, 0.002, -0.012); G.scale.setScalar(9.5); g.add(G); return { h: 1.2, w: 3, eye: 1.4, move() {} };
  },
};
export const names = Object.keys(B);
const smooth = (x) => x * x * (3 - 2 * x);

/** Turned a little, so depth (telescopic leaves, the hermetic press, the swing) reads in the cycle films. */
const YAW = 0.42;

export async function build(name, opts = {}) {
  const cycle = !!opts.cycle;
  const scene = new THREE.Scene(); scene.environment = await hdri("studio_small_08"); scene.environmentIntensity = 0.1; scene.background = new THREE.Color(0x101312);
  const M = metals(); M.bronze = phys({ color: 0x9b8468, metalness: 1, roughness: 0.32 });
  const table = new THREE.Group(); scene.add(table); const P = B[(cycle && CYCLES[name].model) || name](table, M), cx = P.cx || 0; for (const c of table.children) c.position.x -= cx;
  // Polished dark floor, a low plinth with a light line around it.
  const fl = phys({ color: 0x131615, roughness: 0.16, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.1 }); const R = 2.2;
  cyl(scene, fl, 8.5, 0.1, 0, -0.13, 0, "y", 128);
  // A curved backdrop, washed from a light hidden behind the edge of the floor.
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 16, 96, 1, true), phys({ color: 0x565b57, roughness: 1, side: THREE.DoubleSide })); wall.position.y = 5; scene.add(wall);
  const wash = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.09, 8, 80, 1.5), glow(0xffd8b4, 26)); wash.rotation.set(Math.PI / 2, 0, 0); wash.rotation.z = -Math.PI / 2 - 0.75; wash.position.y = -0.9; scene.add(wash); cyl(scene, phys({ color: 0x1c201e, roughness: 0.28 }), R, 0.07, 0, -0.035, 0, "y", 160);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.012, 0.008, 12, 200), glow(0xffd9ae, 9)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.062; scene.add(ring);
  // Softboxes the metal and glass catch as they turn. All stand outside the frame.
  const soft = (w, h, i, pos, at, col) => { const b = box(scene, glow(col, i), w, h, 0.04, ...pos); b.lookAt(...at); };
  soft(3.2, 4.2, 9, [-6.2, 3.6, 4.6], [0, 1.2, 0], 0xffe6cc); soft(0.7, 5, 15, [6.2, 2.6, 1.2], [0, 1.2, 0], 0xdfe9ff); soft(0.6, 5, 20, [-5.6, 2.8, -4.4], [0, 1.3, 0], 0xdde8ff); soft(0.6, 5, 17, [5.4, 2.8, -4.8], [0, 1.3, 0], 0xffdcb8); soft(6, 1.6, 8, [0, 7, 1], [0, 0, 0], 0xfff3e6);
  soft(7, 2.6, 5, [-1.5, 6.6, 9.5], [0, 1, 0], 0xfff1e2); soft(2.2, 5, 3.2, [-5.2, 2.6, 9], [0, 1.2, 0], 0xffe9d2);
  const camera = new THREE.PerspectiveCamera(26, 1.25, 0.1, 60);
  // Lights that switch during a film (radar, sensors, selector) need the tracer to re-read materials.
  if (cycle) return { scene, camera, exposure: 1, liveMaterials: true, pose(t, aspect) {
    const s = t * seconds(name), k = at(name, s);
    table.rotation.y = YAW; P.move(k, k / 2); // the revolving door: k is a third of a turn
    if (P.sense) { const [a, b] = CYCLES[name].sense; P.sense(s >= a && s < b); }
    camera.aspect = aspect; const tan = Math.tan(THREE.MathUtils.degToRad(13));
    const F = P.focus ?? CYCLES[name].focus;
    if (F) { const D = F.span / 2 / tan + 0.4; const fx = F.x ?? 0; camera.position.set(fx, F.y + (F.rise ?? 0.22), D); camera.lookAt(fx, F.y, 0); }
    else { const need = Math.max(P.h * 1.3, (P.w * 1.2) / aspect), D = need / 2 / tan + 0.6; camera.position.set(0, (P.eye || 1.75) + 0.3, D); camera.lookAt(0, P.h * 0.5 - 0.04, 0); }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
  } };
  return { scene, camera, exposure: 1, pose(t, aspect) {
    table.rotation.y = 0.5 - t * Math.PI * 2; P.move(smooth(0.5 - 0.5 * Math.cos(t * Math.PI * 2)), t);
    const need = Math.max(P.h * 1.36, Math.max(P.w * 1.12, 2 * R * 0.84) / aspect), D = need / 2 / Math.tan(THREE.MathUtils.degToRad(13)) + 0.6;
    camera.aspect = aspect; const at = new THREE.Vector3(0, P.h * 0.5 - 0.04, 0); camera.position.set(0, (P.eye || 1.75) + 0.35, D); camera.lookAt(at); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
  } };
}
