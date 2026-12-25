import * as THREE from "three/webgpu";
import { WebGPUPathTracer, OIDNDenoiser, TRANSMISSIVE_BACKGROUND_ENVIRONMENT } from "three-gpu-pathtracer/webgpu";
import { initUNetFromURL } from "oidn-webgpu";
import * as entrance from "./entrance.js";
import * as products from "./products.js";
import * as leaves from "./leaves.js";
import * as spin from "./spin.js";
import * as street from "./street.js";

const canvas = document.querySelector("canvas");
const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, powerPreference: "high-performance", trackTimestamp: true, alpha: true });
let pt, cur;
window.start = async (name, opts = {}) => {
  await renderer.init();
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  cur = name === "street" ? await street.build() : name === "entrance" ? await entrance.build(opts) : name.startsWith("spin:") ? await spin.build(name.slice(5), opts) : name === "leaves" ? await leaves.build() : await products.build(name, opts);
  renderer.toneMappingExposure = opts.exposure ?? cur.exposure ?? 1;
  pt ??= new WebGPUPathTracer(renderer);
  pt.maxBounces = opts.bounces ?? 8; pt.dynamicLowRes = false; pt.renderDelay = 0; pt.fadeDuration = 0;
  pt.targetFrameTime = 120; pt.clampIndirect = 6; pt.transmissiveBackground = TRANSMISSIVE_BACKGROUND_ENVIRONMENT;
  if (!opts.noDenoise) pt.setDenoiser(new OIDNDenoiser({ initUNetFromURL, auxWeightsUrl: "/node_modules/oidn-weights/rt_hdr_alb_nrm.tza" }));
  window.ready = false;
  return renderer.backend.device?.adapterInfo?.description || renderer.backend.isWebGPUBackend;
};
window.shot = async ({ t = 0, w = 1280, h = 720, spp = 64, type = "image/png", q = 1 }) => {
  const t0 = performance.now();
  renderer.setSize(w, h, false);
  cur.pose(t, w / h);
  if (!window.ready) { await pt.setScene(cur.scene, cur.camera); window.ready = true; }
  else { pt.updateTransforms(); pt.updateCamera(); if (cur.liveMaterials) pt.updateMaterials(); }
  pt.maxSamples = spp; pt.reset();
  let done = false; const on = () => (done = true); pt.addEventListener("complete", on);
  let err; const de = (e) => (err = e.error); 
  while (!done && performance.now() - t0 < 400000) { pt.renderSample(); await new Promise((r) => setTimeout(r, 0)); }
  pt.removeEventListener("complete", on);
  pt.renderSample();
  const blob = await new Promise((r) => canvas.toBlob(r, type, q));
  const url = `/save/${window.outName}`;
  await fetch(url, { method: "POST", body: blob });
  return { ms: Math.round(performance.now() - t0), done, err: err?.message, kb: Math.round(blob.size / 1024) };
};
window.loaded = true;
