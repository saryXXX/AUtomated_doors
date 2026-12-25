// End-to-end tests of the API against a real Postgres. Needs DATABASE_URL pointing at a database
// whose name ends in _test (it is emptied first), with migrations applied:
//   DATABASE_URL=postgres://gaap:gaap@localhost:5444/gaap_test npx prisma migrate deploy && npm test
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const url = process.env.DATABASE_URL ?? "";
if (!/_test(\?|$)/.test(url)) throw new Error("Refusing to run: DATABASE_URL must name a database ending in _test");
process.env.MEDIA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "gaap-api-"));

const { buildApp } = await import("../src/app.ts");
const { prisma, seedCatalogue } = await import("../src/db.ts");
const { createUser } = await import("../src/routes/users.ts");
const { codeAt } = await import("../src/lib/totp.ts");
const { initGeo } = await import("../src/lib/geo.ts");
const { worker, stopWorker } = await import("../src/jobs.ts");

type App = Awaited<ReturnType<typeof buildApp>>;
let app: App;

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function unbase32(s: string) {
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const c of s.replace(/\s/g, "")) {
    value = (value << 5) | B32.indexOf(c);
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

/** A tiny browser: keeps the session cookie, sends the admin header on changes. */
let nextIp = 1;
/** Each test browser has its own address (TEST-NET-3), as real visitors do, so rate limits apply per browser. */
function client() {
  let cookie = "";
  const ip = `203.0.113.${nextIp++}`;
  const call = async (method: string, url: string, body?: unknown, headers: Record<string, string> = {}) => {
    const res = await app.inject({
      method: method as "GET", url,
      headers: { "x-forwarded-for": ip, ...(cookie && { cookie }), ...(method !== "GET" && { "x-gaap-admin": "1" }), ...headers },
      ...(body !== undefined && { payload: body as object }),
    });
    const set = res.headers["set-cookie"];
    if (set) cookie = String(Array.isArray(set) ? set[0] : set).split(";")[0];
    lastCookie.set(call, cookie);
    return { status: res.statusCode, body: res.headers["content-type"]?.includes("json") ? res.json() : res.body, headers: res.headers };
  };
  return call;
}
const lastCookie = new WeakMap<object, string>();
const cookieOf = (c: object) => lastCookie.get(c) ?? "";

/** Signs in a new account all the way: password change, and two-factor when asked. */
async function signedIn(role: "admin" | "editor" | "viewer", withTotp = role === "admin") {
  const email = `${role}-${Math.random().toString(36).slice(2, 8)}@example.tn`;
  const { temporaryPassword } = await createUser(email, `Test ${role}`, role);
  const c = client();
  assert.equal((await c("POST", "/api/auth/login", { email, password: temporaryPassword })).status, 200);
  const pw = "correct horse battery staple";
  assert.equal((await c("POST", "/api/auth/password", { current: temporaryPassword, next: pw })).status, 200);
  if (withTotp) {
    const start = await c("POST", "/api/auth/totp/start");
    const secret = unbase32(start.body.secret);
    assert.ok(String(start.body.qr).startsWith("<svg"));
    assert.equal((await c("POST", "/api/auth/totp/confirm", { code: codeAt(secret, Math.floor(Date.now() / 30000)) })).status, 200);
  }
  return { c, email, pw };
}

before(async () => {
  await prisma.$executeRawUnsafe(`truncate users, sessions, products, media_assets, jobs, publishes, events, daily_salts, audit_log, render_agents, render_jobs, requests, request_events restart identity cascade`);
  await seedCatalogue();
  await initGeo();
  app = await buildApp();
});
after(async () => {
  stopWorker();
  await app.close();
  await prisma.$disconnect();
});

test("wrong passwords are refused the same way, and the account locks after five", async () => {
  const email = "lock@example.tn";
  await createUser(email, "Lock Test", "viewer");
  const c = client();
  const unknown = await c("POST", "/api/auth/login", { email: "nobody@example.tn", password: "x" });
  // Ten tries a minute per address; the account lock is tested within that.
  const wrong = await c("POST", "/api/auth/login", { email, password: "x" });
  assert.equal(unknown.status, 401);
  assert.deepEqual(unknown.body, wrong.body, "an unknown email must look like a wrong password");
  for (let i = 0; i < 4; i++) await c("POST", "/api/auth/login", { email, password: "x" });
  assert.equal((await c("POST", "/api/auth/login", { email, password: "x" })).status, 429);
});

test("a temporary password must be changed, and admins must set up two-factor, before anything else", async () => {
  const email = "new-admin@example.tn";
  const { temporaryPassword } = await createUser(email, "New Admin", "admin");
  const c = client();
  await c("POST", "/api/auth/login", { email, password: temporaryPassword });
  const blocked = await c("GET", "/api/products");
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.setup, true);
  assert.equal((await c("POST", "/api/auth/password", { current: temporaryPassword, next: "short" })).status, 400);
  await c("POST", "/api/auth/password", { current: temporaryPassword, next: "a much longer pass phrase" });
  assert.equal((await c("GET", "/api/products")).status, 403, "admin without two-factor is still blocked");
});

test("two-factor sign-in: a code works once, and the session is replaced", async () => {
  const { c, email, pw } = await signedIn("admin");
  await c("POST", "/api/auth/logout");
  const c2 = client();
  const first = await c2("POST", "/api/auth/login", { email, password: pw });
  assert.equal(first.body.needsCode, true);
  assert.equal((await c2("GET", "/api/products")).status, 401, "no access between password and code");
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  const { open } = await import("../src/lib/crypto.ts");
  const secret = open(user.totpSecret!);
  // The code used at setup cannot be replayed; the next step's code works.
  const step = Math.floor(Date.now() / 30000) + 1;
  assert.equal((await c2("POST", "/api/auth/code", { code: "000000" })).status, 401);
  assert.equal((await c2("POST", "/api/auth/code", { code: codeAt(secret, step) })).status, 200);
  assert.equal((await c2("GET", "/api/products")).status, 200);
  assert.equal((await c2("POST", "/api/auth/code", { code: codeAt(secret, step) })).body.id !== undefined, true);
});

test("changes need the admin app's header: a form on another site cannot post", async () => {
  const { c } = await signedIn("editor");
  const forged = await c("PUT", "/api/products/key-switch", {}, { "x-gaap-admin": "", origin: "https://evil.example" });
  assert.equal(forged.status, 403);
});

test("roles: viewers read, editors edit, only admins manage accounts", async () => {
  const viewer = await signedIn("viewer");
  const editor = await signedIn("editor");
  const p = (await viewer.c("GET", "/api/products/key-switch")).body.data;
  assert.equal(p.slug, "key-switch");
  assert.equal((await viewer.c("PUT", "/api/products/key-switch", p)).status, 403);
  assert.equal((await editor.c("GET", "/api/users")).status, 403);
  const changed = await editor.c("PUT", "/api/products/key-switch", { ...p, summary: "Opens or locks the door with a key, from outside." });
  assert.equal(changed.status, 200);
  const bad = await editor.c("PUT", "/api/products/key-switch", { ...p, category: "spaceships", slug: "Bad Slug" });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.errors.category && bad.body.errors.slug);
  const audit = await prisma.auditEntry.findFirst({ where: { action: "product.changed", target: "key-switch" } });
  assert.ok(audit, "changes are in the audit trail");
});

test("the last admin cannot be demoted or disabled", async () => {
  await prisma.user.updateMany({ where: { role: "admin" }, data: { disabled: true } });
  const { c } = await signedIn("admin");
  const all = (await c("GET", "/api/users")).body as { id: string; email: string; role: string; disabled: boolean }[];
  const me = all.find((u) => u.role === "admin" && !u.disabled)!;
  assert.equal((await c("PATCH", `/api/users/${me.id}`, { role: "viewer" })).status, 400);
  await prisma.user.updateMany({ where: { role: "admin" }, data: { disabled: false } });
});

test("visits are counted without cookies, by place, and bots and staff are left out", async () => {
  await prisma.event.deleteMany();
  const send = (ip: string, body: object, ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36", extra: Record<string, string> = {}) =>
    app.inject({ method: "POST", url: "/api/collect", headers: { "content-type": "text/plain", "x-forwarded-for": ip, "user-agent": ua, "sec-fetch-site": "same-origin", ...extra }, payload: JSON.stringify(body) });
  const sfax = "41.226.11.1", tunis = "197.0.0.1", paris = "2a01:e0a::1";
  assert.equal((await send(sfax, { k: "view", p: "/products/bi-parting-sliding-door/", r: "https://www.google.com/search", w: 390 })).statusCode, 204);
  await send(sfax, { k: "view", p: "/products/bi-parting-sliding-door/", w: 390 }); // same visitor, same day
  await send(tunis, { k: "view", p: "/products/?category=sliding", w: 1440 });
  await send(tunis, { k: "quote", p: "/quote/", s: "bi-parting-sliding-door", w: 1440 });
  await send(paris, { k: "view", p: "/products/radar-motion-sensor/", w: 800 });
  await send(paris, { k: "view", p: "/" }, "Googlebot/2.1 (+http://www.google.com/bot.html)"); // a bot
  await send(sfax, { k: "view", p: "/products/does-not-exist/" }); // not a product: counted as a page only
  const { c } = await signedIn("viewer");
  // Signed-in staff browsing the site are not counted.
  await send(paris, { k: "view", p: "/products/key-switch/" }, undefined, { cookie: cookieOf(c) });

  assert.equal(await prisma.event.count({ where: { ip: "2a01:e0a::1" } }), 1, "the bot and the staff visit are not stored");
  assert.equal((await c("GET", "/api/visitors")).status, 403, "addresses are for admins only");

  const s = (await c("GET", "/api/stats")).body;
  assert.equal(s.totals.views, 5);
  assert.equal(s.totals.visitors, 3);
  assert.equal(s.totals.quotes, 1);
  const bp = s.products.find((x: { product: string }) => x.product === "bi-parting-sliding-door");
  assert.deepEqual([bp.views, bp.visitors, bp.quotes, bp.category], [2, 1, 1, "sliding"]);
  assert.ok(s.categories.find((x: { category: string; views: number }) => x.category === "sliding").views >= 3);
  assert.deepEqual(s.countries.map((x: { country: string }) => x.country).sort(), ["FR", "TN"]);
  assert.deepEqual(s.regions.map((x: { region: string }) => x.region).sort(), ["TN-11", "TN-61"]);
  assert.deepEqual(s.referrers, [{ referrer: "google.com", visitors: 1 }]);
  assert.ok(s.devices.find((x: { device: string }) => x.device === "phone"));
  assert.equal(s.daily.length, 30);

  const csv = await c("GET", "/api/stats/export.csv");
  assert.match(String(csv.body), /^time,kind,path/);
  assert.ok(!String(csv.body).includes("41.226"), "no IP in the export");
});

/** multipart/form-data body from files and fields. */
function multipart(files: { name: string; field?: string; data: Buffer }[], fields: Record<string, string> = {}) {
  const boundary = "----gaap" + Math.random().toString(16).slice(2);
  const parts: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  for (const f of files)
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${f.field ?? f.name}"; filename="${f.name}"\r\nContent-Type: application/octet-stream\r\n\r\n`), f.data, Buffer.from("\r\n"));
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return { payload: Buffer.concat(parts), headers: { "content-type": `multipart/form-data; boundary=${boundary}` } };
}

test("an uploaded photo is checked, processed in the background and can be attached", async () => {
  const { c } = await signedIn("editor");
  const img = await sharp(fs.readFileSync(new URL("../../public/media/spin/sliding-d/000.webp", import.meta.url))).resize(1800, 1440).jpeg().toBuffer();
  // Fake image refused by content.
  const send = async (files: { name: string; data: Buffer }[], kind = "photo") => {
    const m = multipart(files, { product: "key-switch" });
    const res = await app.inject({ method: "POST", url: `/api/media/${kind}`, payload: m.payload, headers: { ...m.headers, "x-gaap-admin": "1", cookie: cookieOf(c) } });
    return { status: res.statusCode, body: res.json() };
  };
  assert.equal((await send([{ name: "evil.jpg", data: Buffer.from("<script>") }])).status, 415);
  assert.equal((await send([{ name: "a.jpg", data: img }], "spin")).status, 400, "a turntable needs 8+ photos");
  const up = await send([{ name: "door.jpg", data: img }]);
  assert.equal(up.status, 202);
  const run = worker();
  let asset;
  for (let i = 0; i < 40; i++) {
    asset = (await c("GET", `/api/media/${up.body.id}`)).body;
    if (asset.status === "ready" || asset.status === "failed") break;
    await new Promise((r) => setTimeout(r, 250));
  }
  stopWorker();
  await run;
  assert.equal(asset.status, "ready");
  assert.equal(asset.meta.width, 1600);
  const p = (await c("GET", "/api/products/key-switch")).body.data;
  const saved = await c("PUT", "/api/products/key-switch", { ...p, photos: [{ ...asset.meta, alt: "Key switch on a shop front" }] });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.photos[0].motion, "push-in");
});

test("render agents: a token, a claimed job, progress, a checked hand-in that updates the product", async () => {
  const admin = await signedIn("admin");
  const created = await admin.c("POST", "/api/render-agents", { name: "Studio PC" });
  assert.equal(created.status, 200);
  const auth = { authorization: `Bearer ${created.body.token}` };
  const agentCall = (method: string, url: string, payload?: object) => app.inject({ method: method as "POST", url, headers: auth, ...(payload && { payload }) });

  const editor = await signedIn("editor");
  assert.equal((await editor.c("POST", "/api/renders", { kind: "spin", product: "bi-parting-sliding-door" })).status, 400, "needs a 3D door first");
  const p = (await editor.c("GET", "/api/products/bi-parting-sliding-door")).body.data;
  const door = { type: "sliding", widthMm: 2400, heightMm: 2500, finish: "black-powder", glazing: "low-iron", marking: true };
  assert.equal((await editor.c("PUT", "/api/products/bi-parting-sliding-door", { ...p, door })).status, 200);
  const queued = await editor.c("POST", "/api/renders", { kind: "spin", product: "bi-parting-sliding-door" });
  assert.equal(queued.status, 202);

  assert.equal((await app.inject({ method: "POST", url: "/api/agent/claim", headers: { authorization: "Bearer wrong-token-wrong-token-wrong" } })).statusCode, 401);
  assert.equal((await agentCall("POST", "/api/agent/hello", { info: { blender: "4.5", gpu: "test" } })).statusCode, 200);
  const job = (await agentCall("POST", "/api/agent/claim")).json();
  assert.equal(job.kind, "spin");
  assert.deepEqual(job.input.door, door);
  assert.equal((await agentCall("POST", "/api/agent/claim")).statusCode, 204, "nothing else to take");
  assert.equal((await agentCall("POST", `/api/agent/jobs/${job.id}/progress`, { progress: 40 })).json().cancel, false);

  // Hand in: frames, two videos, a poster. A fake video is refused.
  const frame = await sharp({ create: { width: 1400, height: 1120, channels: 3, background: "#ccc" } }).webp().toBuffer();
  const small = await sharp({ create: { width: 900, height: 720, channels: 3, background: "#ccc" } }).webp().toBuffer();
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(64)]);
  const webm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(64)]);
  const files = [
    ...Array.from({ length: 24 }, (_, i) => ({ name: `d/${String(i).padStart(3, "0")}.webp`, data: frame })),
    ...Array.from({ length: 24 }, (_, i) => ({ name: `m/${String(i).padStart(3, "0")}.webp`, data: small })),
    { name: "film.mp4", data: mp4 }, { name: "film.webm", data: webm }, { name: "poster.webp", data: frame },
  ];
  const m = multipart(files, { meta: JSON.stringify({ seconds: 6, width: 1920, height: 1080 }) });
  const done = await app.inject({ method: "POST", url: `/api/agent/jobs/${job.id}/result`, payload: m.payload, headers: { ...m.headers, ...auth } });
  assert.equal(done.statusCode, 200, done.body);
  const after = (await editor.c("GET", "/api/products/bi-parting-sliding-door")).body.data;
  assert.equal(after.spin.count, 24);
  assert.match(after.film.mp4, /^media\/u\/[0-9a-f-]{36}\/film\.mp4$/);
  const jobs = (await editor.c("GET", "/api/renders?product=bi-parting-sliding-door")).body;
  assert.equal(jobs.jobs[0].status, "done");
  assert.equal(jobs.agentsOnline, 1);

  // A second job with a fake video file is refused and marked failed.
  const again = await editor.c("POST", "/api/renders", { kind: "spin", product: "bi-parting-sliding-door" });
  const job2 = (await agentCall("POST", "/api/agent/claim")).json();
  assert.equal(job2.id, again.body.id);
  const bad = multipart([...files.slice(0, 48), { name: "film.mp4", data: Buffer.from("not a video at all, really") }, { name: "film.webm", data: webm }, { name: "poster.webp", data: frame }], { meta: JSON.stringify({ seconds: 6, width: 1920, height: 1080 }) });
  const refused = await app.inject({ method: "POST", url: `/api/agent/jobs/${job2.id}/result`, payload: bad.payload, headers: { ...bad.headers, ...auth } });
  assert.equal(refused.statusCode, 400);
});

test("publishing: one at a time, and the dashboard shows unpublished changes", async () => {
  const { c } = await signedIn("editor");
  const status = (await c("GET", "/api/publish")).body;
  assert.ok(status.changed.length >= 1);
  assert.equal((await c("POST", "/api/publish")).status, 202);
  assert.equal((await c("POST", "/api/publish")).status, 409);
});

/** A mail server just big enough for nodemailer: it accepts every message and keeps it. */
async function fakeSmtp() {
  const net = await import("node:net");
  const got: string[] = [];
  const server = net.createServer((s) => {
    let data = false, buf = "";
    s.write("220 test ESMTP\r\n");
    s.on("data", (chunk) => {
      buf += chunk.toString();
      let i;
      while ((i = buf.indexOf("\r\n")) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (data) {
          if (line === ".") { data = false; s.write("250 queued\r\n"); } else got[got.length - 1] += line + "\n";
          continue;
        }
        const cmd = line.slice(0, 4).toUpperCase();
        if (cmd === "EHLO" || cmd === "HELO") s.write("250 test\r\n");
        else if (cmd === "DATA") { data = true; got.push(""); s.write("354 go\r\n"); }
        else if (cmd === "QUIT") { s.write("221 bye\r\n"); s.end(); }
        else s.write("250 ok\r\n");
      }
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return { got, port: (server.address() as { port: number }).port, close: () => server.close() };
}

test("quote requests: sent from the site, checked for spam, answered and tracked in the dashboard", async () => {
  const { config } = await import("../src/config.ts");
  const { runMailJob } = await import("../src/requests.ts");
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36";
  const site = client();
  const send = (body: object, headers: Record<string, string> = {}) =>
    site("POST", "/api/requests", body, { "user-agent": UA, "content-type": "application/json", ...headers });
  const quote = {
    kind: "quote", locale: "fr", name: "Amira Ben Salah", company: "Clinique du Lac", email: "Amira@Example.tn", phone: "+216 71 000 000",
    location: "Tunis, clinic entrance", category: "hermetic", requirements: "Two operating theatre doors.", elapsed: 9000,
    items: [{ slug: "bi-parting-sliding-door", qty: 2 }, { slug: "no-such-door", qty: 1 }], product: "bi-parting-sliding-door", path: "/quote/", w: 1440,
  };

  // The visitor looked at a product first: the request will show it.
  await site("POST", "/api/collect", JSON.stringify({ p: "/products/bi-parting-sliding-door/", w: 1440 }), { "user-agent": UA, "content-type": "text/plain" });

  const missing = await send({ ...quote, location: "", requirements: " " });
  assert.equal(missing.status, 400);
  assert.deepEqual(Object.keys(missing.body.errors).sort(), ["location", "requirements"]);
  assert.equal((await send(quote, { "sec-fetch-site": "cross-site" })).status, 403);

  const quotesBefore = await prisma.event.count({ where: { kind: "quote" } });
  const ok = await send(quote);
  assert.equal(ok.status, 201);
  assert.match(ok.body.ref, /^GAAP-[2-9A-HJKMNP-Z]{6}$/);
  const saved = await prisma.request.findUniqueOrThrow({ where: { ref: ok.body.ref } });
  assert.equal(saved.status, "new");
  assert.equal(saved.email, "amira@example.tn");
  assert.deepEqual(saved.items, [{ slug: "bi-parting-sliding-door", name: (saved.items as { name: string }[])[0].name, qty: 2 }], "unknown products are dropped");
  assert.deepEqual(saved.products, ["bi-parting-sliding-door"]);
  assert.equal(await prisma.event.count({ where: { kind: "quote" } }), quotesBefore + 1, "a real quote counts in the visit statistics");

  // A bot filling the hidden field gets an answer but nothing is kept; one posting instantly is kept as spam.
  const before = await prisma.request.count();
  assert.equal((await send({ ...quote, website: "http://spam.example" })).status, 201);
  assert.equal(await prisma.request.count(), before);
  const fast = await send({ kind: "contact", name: "Bot", email: "bot@example.com", message: "Buy now", elapsed: 300 });
  assert.equal((await prisma.request.findUniqueOrThrow({ where: { ref: fast.body.ref } })).status, "spam");
  assert.equal((await send(quote)).status, 429, "five requests an hour per address");

  // Viewers see the numbers, not the people.
  const viewer = await signedIn("viewer");
  assert.equal((await viewer.c("GET", "/api/requests")).status, 403);
  const stats = (await viewer.c("GET", "/api/stats/requests")).body;
  assert.equal(stats.totals.quotes, 1);
  assert.equal(stats.totals.spam, 1);
  assert.equal(stats.products[0].product, "bi-parting-sliding-door");
  assert.ok(stats.products[0].visitors >= 1, "product page visitors sit beside the requests");

  const { c } = await signedIn("editor");
  const list = (await c("GET", "/api/requests?q=clinique")).body;
  assert.equal(list.total, 1);
  assert.equal(list.mail, false);
  assert.equal((await c("GET", "/api/requests/count")).body.new, 1);
  const id = list.rows[0].id;
  const detail = (await c("GET", `/api/requests/${id}`)).body;
  assert.equal(detail.visitor, undefined, "the visit code never leaves the server");
  assert.deepEqual(detail.journey.map((j: { kind: string }) => j.kind), ["view", "quote"]);
  assert.equal(detail.events[0].type, "received");

  // Taking it on moves it to in progress; a note stays internal.
  const me = (await c("GET", "/api/auth/me")).body;
  assert.equal((await c("PATCH", `/api/requests/${id}`, { assigneeId: me.id })).status, 200);
  assert.equal((await c("POST", `/api/requests/${id}/notes`, { body: "Call back Monday." })).status, 201);

  // No mail server yet: replying by email is refused, answering by phone is recorded.
  assert.equal((await c("POST", `/api/requests/${id}/reply`, { body: "Bonjour" })).status, 409);
  assert.equal((await c("POST", `/api/requests/${id}/answered`, { channel: "phone", body: "Visit booked." })).status, 201);
  let r = await prisma.request.findUniqueOrThrow({ where: { id } });
  assert.equal(r.status, "replied");
  assert.ok(r.firstReplyAt);

  // With a mail server: the reply goes out in the visitor's language, and new requests alert the team.
  const smtp = await fakeSmtp();
  Object.assign(config, { smtpUrl: `smtp://127.0.0.1:${smtp.port}`, mailFrom: "GAAP <devis@example.tn>", notifyTo: "ventes@example.tn" });
  try {
    assert.equal((await c("POST", `/api/requests/${id}/reply`, { body: "Bonjour Madame, voici notre proposition." })).status, 201);
    const job = await prisma.job.findFirstOrThrow({ where: { kind: "mail" }, orderBy: { id: "desc" } });
    await runMailJob(job.payload as { event: number });
    assert.match(smtp.got[0], /To: amira@example\.tn/);
    assert.match(smtp.got[0], /Subject: Votre demande de devis GAAP-/);
    assert.match(smtp.got[0], /voici notre proposition/);
    const reply = await prisma.requestEvent.findFirstOrThrow({ where: { requestId: id, type: "reply", mail: { not: null } } });
    assert.equal(reply.mail, "sent");

    const other = client();
    const msg = await other("POST", "/api/requests", { kind: "contact", locale: "en", name: "Sami", email: "sami@example.tn", message: "Do you service revolving doors?", elapsed: 6000 },
      { "user-agent": UA, "content-type": "application/json" });
    const alert = await prisma.job.findFirstOrThrow({ where: { kind: "mail" }, orderBy: { id: "desc" } });
    await runMailJob(alert.payload as { notify: string });
    assert.match(smtp.got[1], /To: ventes@example\.tn/);
    assert.match(smtp.got[1], new RegExp(`Subject: Message ${msg.body.ref}: Sami`));
    assert.match(smtp.got[1], /Reply-To: sami@example\.tn/);
  } finally {
    Object.assign(config, { smtpUrl: "", mailFrom: "", notifyTo: "" });
    smtp.close();
  }

  const history = (await c("GET", `/api/requests/${id}`)).body.events.map((e: { type: string }) => e.type);
  assert.deepEqual(history, ["received", "assign", "status", "note", "reply", "reply"]);

  // Erasing someone's data is for admins.
  assert.equal((await c("DELETE", `/api/requests/${id}`)).status, 403);
  const admin = await signedIn("admin");
  assert.equal((await admin.c("DELETE", `/api/requests/${id}`)).status, 200);
  r = await prisma.request.findUnique({ where: { id } }) as typeof r;
  assert.equal(r, null);
  assert.equal(await prisma.requestEvent.count({ where: { requestId: id } }), 0);
});

test("returning visitors: admins see each address, its network and its days, for 90 days only", async () => {
  const { forgetOldAddresses } = await import("../src/routes/stats.ts");
  await prisma.event.deleteMany();
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36";
  const send = (ip: string, p: string, ua = UA) =>
    app.inject({ method: "POST", url: "/api/collect", headers: { "content-type": "text/plain", "x-forwarded-for": ip, "user-agent": ua }, payload: JSON.stringify({ k: "view", p, w: 1440 }) });
  const sfax = "41.226.11.1", office = "192.168.1.5";
  await send(sfax, "/products/key-switch/");
  await send(office, "/");
  await send(office, "/en/products/key-switch/");
  const english = await prisma.event.findFirstOrThrow({ where: { path: "/en/products/key-switch/" } });
  assert.deepEqual([english.product, english.category], ["key-switch", "access-sensors"], "an English product page counts for its product");
  await send("8.8.8.8", "/", "Googlebot/2.1 (+http://www.google.com/bot.html)");
  // The same address three days ago: a returning visitor.
  await prisma.event.create({ data: { ts: new Date(Date.now() - 3 * 86400_000), kind: "view", path: "/", visitor: new Uint8Array(16), ip: sfax, asn: 37705, network: "TOPNET" } });

  const editor = await signedIn("editor");
  assert.equal((await editor.c("GET", "/api/visitors")).status, 403);
  const { c } = await signedIn("admin");
  const all = (await c("GET", "/api/visitors")).body;
  assert.equal(all.keepDays, 90);
  assert.deepEqual(all.totals, { addresses: 2, returning: 1 });
  const s = all.rows.find((r: { ip: string }) => r.ip === sfax);
  assert.deepEqual([s.days, s.views, s.network, s.asn, s.country, s.local], [2, 2, "TOPNET", 37705, "TN", false]);
  const o = all.rows.find((r: { ip: string }) => r.ip === office);
  assert.deepEqual([o.days, o.network, o.local], [1, null, true], "an office or home address is marked as a local test");
  assert.deepEqual((await c("GET", "/api/visitors?returning=1")).body.rows.map((r: { ip: string }) => r.ip), [sfax]);

  const one = await c("GET", `/api/visitors/${sfax}`);
  assert.equal(one.body.visits.length, 2);
  assert.equal((await c("GET", "/api/visitors/not-an-ip")).status, 400);
  assert.equal((await c("GET", "/api/visitors/8.8.8.8")).status, 404, "the bot was never stored");

  // A request from that address shows the admin its earlier visits; an editor sees no address.
  const site = (await app.inject({
    method: "POST", url: "/api/requests", headers: { "x-forwarded-for": sfax, "user-agent": UA, "content-type": "application/json" },
    payload: { kind: "contact", locale: "en", name: "Karim Test", email: "karim@example.tn", message: "Do you install in Sfax?", elapsed: 9000 },
  })).json();
  const saved = await prisma.request.findUniqueOrThrow({ where: { ref: site.ref } });
  assert.equal(saved.ip, sfax);
  const forAdmin = (await c("GET", `/api/requests/${saved.id}`)).body;
  assert.deepEqual([forAdmin.address.ip, forAdmin.address.network, forAdmin.address.days], [sfax, "TOPNET", 2]);
  const forEditor = (await editor.c("GET", `/api/requests/${saved.id}`)).body;
  assert.equal(forEditor.address, null);
  assert.ok(!JSON.stringify(forEditor).includes(sfax), "no address anywhere in what an editor gets");
  assert.ok(!String((await c("GET", "/api/stats/export.csv")).body).includes(sfax), "no address in the export");

  // After 90 days the address goes; the visit and its network stay.
  await prisma.event.updateMany({ where: { ip: sfax }, data: { ts: new Date(Date.now() - 91 * 86400_000) } });
  await prisma.request.update({ where: { id: saved.id }, data: { createdAt: new Date(Date.now() - 91 * 86400_000) } });
  assert.ok((await forgetOldAddresses()) >= 3);
  assert.equal(await prisma.event.count({ where: { ip: sfax } }), 0);
  assert.equal(await prisma.event.count({ where: { network: "TOPNET" } }), 2);
  assert.equal((await prisma.request.findUniqueOrThrow({ where: { id: saved.id } })).ip, null);
  assert.equal((await c("GET", `/api/visitors/${sfax}`)).status, 404);
});
