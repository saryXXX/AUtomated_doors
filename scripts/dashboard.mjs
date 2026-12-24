// The dashboard on this computer, in one command.
//   npm run dashboard            start it (the first time it also sets everything up) and open the browser
//   npm run dashboard:stop       stop it; accounts, products and photos are kept
//   npm run dashboard:password   a new temporary password for the local admin account
// Needs Docker Desktop. For a server, see deploy/README.md instead.
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const envFile = path.join(root, ".env");
const ADMIN = "admin@gaap.local";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", ...opts });
const say = (s = "") => console.log(s);
const fail = (s) => {
  console.error(`\n${s}`);
  process.exit(1);
};
const compose = (...args) => run("docker", ["compose", ...args]);

const dockerReady = () => run("docker", ["info"], { stdio: "ignore" }).status === 0;

async function ensureDocker() {
  if (dockerReady()) return;
  say("Starting Docker Desktop...");
  const started = run("docker", ["desktop", "start"], { stdio: "ignore" }).status === 0;
  if (!started && process.platform === "win32") {
    const exe = "C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe";
    if (fs.existsSync(exe)) spawn(exe, [], { detached: true, stdio: "ignore" }).unref();
  }
  for (let i = 0; i < 90 && !dockerReady(); i++) await sleep(2000);
  if (!dockerReady()) fail("Docker is not running. Open Docker Desktop, wait until it says it is running, then run npm run dashboard again.");
}

function readEnv() {
  const env = {};
  if (!fs.existsSync(envFile)) return env;
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

const portFree = (port) =>
  new Promise((resolve) => {
    const s = net.createServer();
    s.once("error", () => resolve(false));
    s.listen(port, "0.0.0.0", () => s.close(() => resolve(true)));
  });

/** First run: random secrets and a free port, saved to .env (never committed). */
async function ensureEnv() {
  const env = readEnv();
  if (env.POSTGRES_PASSWORD && env.APP_KEY) return addTestMail(env);
  if (fs.existsSync(envFile)) fail(".env exists but has no POSTGRES_PASSWORD or APP_KEY. Fill them in (see .env.example) or delete .env.");
  let port = 8090;
  while (!(await portFree(port))) port++;
  const made = {
    POSTGRES_PASSWORD: crypto.randomBytes(24).toString("hex"),
    APP_KEY: crypto.randomBytes(32).toString("hex"),
    WEB_PORT: String(port),
    SITE_URL: `http://localhost:${port}/`,
  };
  fs.writeFileSync(
    envFile,
    "# Made by npm run dashboard for this computer only. Never commit it, never use it on a server.\n" +
      Object.entries(made).map(([k, v]) => `${k}=${v}`).join("\n") + "\n",
  );
  return addTestMail(made);
}

/**
 * Email on this computer goes to a test mailbox (Mailpit), so replies can be tried without
 * reaching anyone. Added once; a .env that already says how to send email is left alone.
 */
async function addTestMail(env) {
  if ("SMTP_URL" in env) return env;
  let port = 8025;
  while (!(await portFree(port))) port++;
  const mail = {
    COMPOSE_PROFILES: "mail",
    MAIL_UI_PORT: String(port),
    SMTP_URL: "smtp://mail:1025",
    MAIL_FROM: "GAAP <devis@gaap.local>",
    NOTIFY_TO: "equipe@gaap.local",
  };
  fs.appendFileSync(
    envFile,
    "\n# Test mailbox: every email the dashboard sends lands at http://localhost:" + port + ", never in a real inbox.\n" +
      Object.entries(mail).map(([k, v]) => `${k}=${v}`).join("\n") + "\n",
  );
  return { ...env, ...mail };
}

/** Builds both images. Docker reuses everything that did not change, so later runs take seconds. */
function buildImages() {
  const first = run("docker", ["image", "inspect", "gaap-app:local"], { stdio: "ignore" }).status !== 0;
  say(first ? "Building the dashboard (first time only: 5 to 10 minutes)..." : "Checking for changes...");
  for (const target of ["app", "web"]) {
    const args = ["build", "--target", target, "-t", `gaap-${target}:local`, "--build-arg", "CODE_VERSION=local", "."];
    const r = run("docker", first ? args : ["build", "-q", ...args.slice(1)], { stdio: first ? "inherit" : ["ignore", "ignore", "pipe"] });
    if (r.status !== 0) fail(`Building the ${target} image failed.${r.stderr ? `\n${r.stderr.slice(-2000)}` : ""}`);
  }
  // The image changes with the code, so its id names the code version: a new one makes the
  // publisher rebuild the site, and the site on this computer always shows the latest code.
  const id = run("docker", ["image", "inspect", "gaap-app:local", "--format", "{{.Id}}"]).stdout.trim();
  process.env.CODE_VERSION = `local-${id.replace(/^sha256:/, "").slice(0, 12)}`;
}

async function waitFor(url, seconds) {
  for (let i = 0; i < seconds; i++) {
    try {
      if ((await fetch(url, { redirect: "manual" })).status < 500) return true;
    } catch {}
    await sleep(1000);
  }
  return false;
}

function openBrowser(url) {
  const [cmd, args] =
    process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(cmd, args, { detached: true, stdio: "ignore" }).unref();
}

function box(lines) {
  const w = Math.max(...lines.map((l) => l.length));
  say(`\n  +${"-".repeat(w + 2)}+`);
  for (const l of lines) say(`  | ${l.padEnd(w)} |`);
  say(`  +${"-".repeat(w + 2)}+\n`);
}

async function start() {
  await ensureDocker();
  const env = await ensureEnv();
  buildImages();
  say("Starting...");
  const up = compose("up", "-d", "--no-build");
  if (up.status !== 0) fail(`Could not start:\n${up.stderr}`);
  const url = `http://localhost:${env.WEB_PORT || 8080}/admin/`;
  if (!(await waitFor(url, 180))) fail("The dashboard did not come up. Details: docker compose logs api");

  const users = compose("exec", "-T", "db", "psql", "-U", "gaap", "-d", "gaap", "-tAc", "select count(*) from users");
  if (users.stdout.trim() === "0") {
    const made = compose("exec", "-T", "api", "node", "src/cli.ts", "create-user", ADMIN, "GAAP Admin", "admin");
    const pass = made.stdout.match(/shown once\): (\S+)/)?.[1];
    if (!pass) fail(`Could not create the first account:\n${made.stderr || made.stdout}`);
    box([
      `Dashboard: ${url}`,
      `Email:     ${ADMIN}`,
      `Password:  ${pass}   (temporary, shown once)`,
      "",
      "On first sign-in you choose your own password and scan a",
      "QR code with an authenticator app (two-factor, for admins).",
    ]);
  } else {
    box([
      `Dashboard: ${url}`,
      `Site:      ${url.replace("/admin/", "/")}`,
      ...(env.COMPOSE_PROFILES?.includes("mail") ? [`Test mail: http://localhost:${env.MAIL_UI_PORT || 8025}/`] : []),
      "",
      "Forgot the password?  npm run dashboard:password",
    ]);
  }
  if (!process.env.GAAP_NO_BROWSER) openBrowser(url);
}

function stop() {
  const r = compose("stop");
  say(r.status === 0 ? "Stopped. Everything is kept; npm run dashboard starts it again." : r.stderr);
}

function password() {
  if (!dockerReady()) fail("Docker is not running. Run npm run dashboard first.");
  const r = compose("exec", "-T", "api", "node", "src/cli.ts", "reset-password", ADMIN);
  const pass = r.stdout.match(/shown once\): (\S+)/)?.[1];
  if (!pass) fail(r.stderr || r.stdout || "Is the dashboard running? Run npm run dashboard first.");
  box([`Email:     ${ADMIN}`, `Password:  ${pass}   (temporary, shown once)`]);
}

const cmd = process.argv[2] ?? "start";
if (cmd === "start") await start();
else if (cmd === "stop") stop();
else if (cmd === "password") password();
else fail("usage: node scripts/dashboard.mjs [start|stop|password]");
