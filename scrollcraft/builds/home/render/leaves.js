// The bi-parting pair used in the industries section: satin glass leaves under an operator, seen square on.
import * as THREE from "three/webgpu";
import { box, phys, glow, glass, hdri, metals, leaf, scan } from "./kit.js";
export const LW = 0.96, LH = 2.46, HEAD = 0.2;
export async function build() {
  const scene = new THREE.Scene(), env = await hdri("modern_evening_street");
  scene.environment = env; scene.background = env; scene.environmentIntensity = 0.9; scene.environmentRotation.y = 1.9;
  const M = metals(); M.bronze.color.set(0x9a8469); M.bronze.roughness = 0.42;
  const satin = glass({ roughness: 0.42, color: 0xe9efe9 });
  for (const s of [-1, 1]) {
    const g = leaf(LW, LH, M.bronze, satin, { stile: 0.06, rail: 0.075, depth: 0.05 });
    g.position.set(s * (LW / 2 + 0.002), 0, 0);
    box(g, M.rubber, 0.01, LH - 0.04, 0.03, (-s * LW) / 2 + s * 0.003, LH / 2, 0.004);
    const dots = phys({ color: 0xf4f5f1, roughness: 0.6 });
    for (const y of [0.95, 1.5]) for (let i = 0; i < 11; i++) box(g, dots, 0.024, 0.024, 0.002, -LW / 2 + 0.13 + i * ((LW - 0.26) / 10), y, 0.004);
    scene.add(g);
  }
  // Operator cover with its radar.
  box(scene, M.bronze, 4, HEAD, 0.2, 0, LH + 0.012 + HEAD / 2, 0.05, { bevel: 0.008 });
  box(scene, M.black, 0.3, 0.066, 0.05, 0, LH + 0.1, 0.17, { bevel: 0.016 });
  box(scene, phys({ color: 0x050505, roughness: 0.08 }), 0.2, 0.032, 0.01, 0, LH + 0.096, 0.194, { bevel: 0.004 });
  box(scene, glow(0x9dff8a, 7), 0.013, 0.006, 0.004, 0.118, LH + 0.112, 0.196);
  // Soft boxes either side of the lens: flat metal only shows what stands behind the camera.
  box(scene, glow(0xffe9d2, 1.7), 2.6, 7, 0.05, -2.2, 3, 9); box(scene, glow(0xc9d8ea, 0.6), 2, 7, 0.05, 2.3, 2, 9);
  box(scene, glow(0xffffff, 2), 5, 0.6, 0.05, 0, 5.4, 6);
  // The lit room that the satin glass turns into a soft gradient.
  const plaster = phys({ color: 0xe0d2bd, roughness: 0.9 }), oak = await scan("oak_veneer_01", { m: 1.6, filter: "saturate(.82) brightness(.9)" });
  box(scene, plaster, 7, 0.1, 5, 0, -0.06, -2.4); box(scene, plaster, 7, 0.1, 5, 0, 3.6, -2.4); box(scene, oak, 7, 3.8, 0.1, 0, 1.8, -4.4);
  for (const s of [-1, 1]) box(scene, plaster, 0.1, 3.8, 5, s * 3, 1.8, -2.4);
  box(scene, glow(0xffd3a6, 26), 4.5, 0.02, 0.1, 0, 3.5, -3.9); box(scene, glow(0xffdcb8, 20), 0.08, 0.02, 3.6, -1.2, 3.52, -2.2); box(scene, glow(0xffdcb8, 20), 0.08, 0.02, 3.6, 1.2, 3.52, -2.2);
  box(scene, plaster, 2.6, 1, 0.5, 0, 0.5, -3.2); box(scene, glow(0xffd3a6, 22), 2.5, 0.02, 0.04, 0, 0.03, -2.92);
  // A long lens, so the edges stay parallel and each leaf can be cut out on its own.
  const camera = new THREE.PerspectiveCamera(1, 1, 1, 60); const D = 24, full = LH + 0.012 + HEAD;
  return { scene, camera, exposure: 1, pose(_t, aspect) { camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(full / 2 / D)); camera.position.set(0, full / 2, D); camera.lookAt(0, full / 2, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); } };
}
