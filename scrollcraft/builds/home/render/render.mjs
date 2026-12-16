// node render.mjs <scene> <outDir> <w> <h> <spp> <t0,t1,...|count> [name] : path-traces frames in local Chrome.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { build } from "esbuild"; import { createRequire } from "node:module";
const here = path.resolve(import.meta.dirname); process.chdir(here);
const { chromium } = createRequire(path.resolve(here, "../../../../package.json"))("playwright-core");
const [scene, out, w, h, spp, ts, opt = "{}"] = process.argv.slice(2); const opts = JSON.parse(opt);
fs.mkdirSync(out, { recursive: true });
await build({ entryPoints: ["main.js"], bundle: true, format: "esm", outfile: `out/bundle-${process.pid}.js`, logLevel: "error", target: "esnext" });
const types = { ".js": "text/javascript", ".html": "text/html", ".jpg": "image/jpeg", ".gltf": "model/gltf+json" };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (u.startsWith("/save/")) { const c = []; q.on("data", (d) => c.push(d)); q.on("end", () => { fs.writeFileSync(path.join(out, path.basename(u)), Buffer.concat(c)); s.end("ok"); }); return; }
  if (u === "/") { s.setHeader("content-type", "text/html"); return s.end('<body style="margin:0;background:#000"><canvas></canvas><script type=module src="/out/bundle-' + process.pid + '.js"></script>'); }
  const f = path.join(here, u); if (!f.startsWith(here) || !fs.existsSync(f)) { console.log("404", u); s.statusCode = 404; return s.end(); }
  s.setHeader("content-type", types[path.extname(f)] || "application/octet-stream"); const data = fs.readFileSync(f); s.setHeader("content-length", data.length); s.end(data);
}).listen(0, "127.0.0.1"); await new Promise((r) => srv.once("listening", r));
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--enable-unsafe-webgpu", "--force_high_performance_gpu", "--disable-background-timer-throttling", "--enable-dawn-features=allow_unsafe_apis"] });
const p = await b.newPage(); p.setDefaultTimeout(0);
p.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log("[page]", m.text().slice(0, 400))); p.on("requestfailed", (r) => console.log("[fail]", r.url(), r.failure()?.errorText)); p.on("pageerror", (e) => console.log("[err]", e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.loaded);
if (opts.probe) { console.log(await p.evaluate(async (u) => { const o = []; for (const x of u) { try { const r = await fetch(x); const b = await r.arrayBuffer(); o.push([x, r.status, b.byteLength]); } catch (e) { o.push([x, String(e)]); } } return o; }, opts.probe)); process.exit(); }
const t0 = Date.now();
console.log("gpu", await p.evaluate(([s, o]) => window.start(s, o), [scene, opts]));
const list = ts.includes(",") || ts.includes(".") || ts === "0" || ts === "1" ? ts.split(",").map(Number) : Array.from({ length: +ts }, (_, i) => i / (+ts - 1));
const seq = list.length > 20;
for (let i = opts.from || 0; i < (opts.to || list.length); i++) {
  const name = opts.name ? `${opts.name}.png` : seq ? `f${String(i).padStart(3, "0")}.png` : `t${String(Math.round(list[i] * 1000)).padStart(4, "0")}.png`;
  if (seq && !opts.force && fs.existsSync(path.join(out, name))) continue;
  const r = await p.evaluate(([a, n]) => { window.outName = n; return window.shot(a); }, [{ t: list[i], w: +w, h: +h, spp: +spp }, name]);
  if (!seq || i % 10 === 0 || !r.done) console.log(name, JSON.stringify(r), "total", Math.round((Date.now() - t0) / 1000) + "s");
}
await b.close(); srv.close(); fs.rmSync(`out/bundle-${process.pid}.js`);
