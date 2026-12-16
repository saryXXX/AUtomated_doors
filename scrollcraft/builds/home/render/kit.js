// Shared modelling helpers and materials. Units are metres.
import * as THREE from "three/webgpu";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

/** Loads a texture, optionally graded (CSS filter) so one scan can become several stones. */
export async function tex(name, { filter = "", srgb = true, size = 2048 } = {}) {
  const img = await createImageBitmap(await (await fetch(`/assets/tex/${name}.jpg`)).blob());
  const c = new OffscreenCanvas(size, size), g = c.getContext("2d");
  if (filter) g.filter = filter;
  g.drawImage(img, 0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}
export async function scan(name, { filter, m = 2, rough = 1, normal = 1, color = 0xffffff, noRough, ...rest } = {}) {
  const [map, normalMap, roughnessMap] = await Promise.all([
    tex(name + "_diff", { filter }), tex(name + "_nor", { srgb: false }), noRough ? null : tex(name + "_rough", { srgb: false }),
  ]);
  const mat = new THREE.MeshPhysicalMaterial({ map, normalMap, roughnessMap, roughness: rough, color, normalScale: new THREE.Vector2(normal, normal), ...rest });
  mat.userData.m = m; // metres covered by one tile
  return mat;
}
export const phys = (o) => new THREE.MeshPhysicalMaterial(o);
export const glow = (hex, i) => { const m = new THREE.MeshPhysicalMaterial({ color: 0x000000, emissive: hex, emissiveIntensity: i, roughness: 1 }); return m; };
/** Architectural glass: thin wall, faint green-grey tint, full Fresnel reflection. */
export const glass = (o = {}) => phys({ color: 0xf1f6f3, roughness: 0, transmission: 1, ior: 1.52, thickness: 0, side: THREE.DoubleSide, ...o });

/** Planar world-scale UVs so every slab of stone or oak has true grain size. */
export function worldUV(geo, m, offset = [0, 0, 0], rot = false) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + offset[0], y = p.getY(i) + offset[1], z = p.getZ(i) + offset[2];
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) [u, v] = [x, z]; else if (ax >= az) [u, v] = [z, y]; else [u, v] = [x, y];
    if (rot) [u, v] = [v, u];
    uv[i * 2] = u / m; uv[i * 2 + 1] = v / m;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}
/** Box given by centre and size. Edges get a small real bevel so they catch light. */
export function box(parent, mat, w, h, d, x, y, z, { bevel = 0, rot = false, shift = 0 } = {}) {
  const r = Math.min(bevel, w / 2.1, h / 2.1, d / 2.1);
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  worldUV(g, mat.userData.m || 1, [x + shift, y + shift * 0.37, z], rot);
  const mesh = new THREE.Mesh(g, mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
export function cyl(parent, mat, r, h, x, y, z, axis = "y", seg = 64) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  if (axis === "x") m.rotation.z = Math.PI / 2;
  if (axis === "z") m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z); parent.add(m); return m;
}
const gltfs = {};
export async function model(name, pick) {
  gltfs[name] ??= new GLTFLoader().loadAsync(`/assets/models/${name}/${name}.gltf`);
  const src = (await gltfs[name]).scene, g = new THREE.Group();
  src.updateMatrixWorld(true);
  src.traverse((o) => {
    if (!o.isMesh || (pick && !pick(o) && !pick(o.parent))) return;
    const c = o.clone(); c.matrixWorld.decompose(c.position, c.quaternion, c.scale);
    g.add(c);
  });
  const b = new THREE.Box3().setFromObject(g), ctr = b.getCenter(new THREE.Vector3());
  for (const c of g.children) { c.position.x -= ctr.x; c.position.z -= ctr.z; }
  return g;
}
export async function hdri(name) {
  const t = await new HDRLoader().loadAsync(`/assets/hdri/${name}.hdr`);
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
/** Common metals. */
export const metals = () => ({
  bronze: phys({ color: 0x7d6a55, metalness: 1, roughness: 0.36 }),
  anod: phys({ color: 0xb9bab6, metalness: 1, roughness: 0.3 }),
  black: phys({ color: 0x0c0d0d, metalness: 0, roughness: 0.42 }),
  rubber: phys({ color: 0x0a0a0a, roughness: 0.85 }),
  brass: phys({ color: 0xb08d57, metalness: 1, roughness: 0.28 }),
  steel: phys({ color: 0xcfd0cd, metalness: 1, roughness: 0.22 }),
});
/** One framed glass leaf, pivot at its centre bottom. */
export function leaf(w, h, M, gl, { stile = 0.055, depth = 0.045, rail = 0.07, pane = true } = {}) {
  const g = new THREE.Group();
  box(g, M, stile, h, depth, -w / 2 + stile / 2, h / 2, 0, { bevel: 0.004 });
  box(g, M, stile, h, depth, w / 2 - stile / 2, h / 2, 0, { bevel: 0.004 });
  box(g, M, w - stile * 2, rail, depth, 0, h - rail / 2, 0, { bevel: 0.004 });
  box(g, M, w - stile * 2, rail * 1.35, depth, 0, (rail * 1.35) / 2, 0, { bevel: 0.004 });
  if (pane) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w - stile * 2, h - rail * 2.35), gl);
    p.position.set(0, (rail * 1.35 + h - rail) / 2, 0);
    g.add(p);
  }
  return g;
}
