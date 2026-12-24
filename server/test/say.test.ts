import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { FR, frenchMessages, toFrench } from "../src/lib/say.ts";

// Every fixed English message the API can send has its French. Messages are the quoted
// sentences in the server code that start with a capital and end with . or ?
test("every server message has a French version", () => {
  const dir = new URL("../src/", import.meta.url);
  const files = fs.readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".ts") && !f.includes("generated") && !/cli\.ts$|say\.ts$/.test(f));
  const missing: string[] = [];
  for (const f of files) {
    const src = fs.readFileSync(new URL(f.split(path.sep).join("/"), dir), "utf8").replace(/console\.\w+\([^)]*\)/g, "");
    for (const [, msg] of src.matchAll(/"([A-Z][^"]{3,}[.?])"/g)) if (toFrench(msg) === msg && !FR[msg]) missing.push(`${f}: ${msg}`);
    for (const [, msg] of src.matchAll(/`([A-Z][^`]{3,}[.?])`/g)) {
      const sample = msg.replace(/\$\{[^}]+\}/g, "12").replace(/12 UTC/, "10:30 UTC");
      if (toFrench(sample) === sample) missing.push(`${f}: ${msg}`);
    }
  }
  // Text written for people other than API callers (log lines, emails built elsewhere) is listed here.
  const notMessages = new Set<string>(["requests.ts: Replying to this email writes to the customer directly, but the reply is then not kept in the dashboard."]);
  assert.deepEqual(missing.filter((m) => !notMessages.has(m)), []);
});

test("an answer's messages are swapped, other text is left alone", () => {
  const body = { error: "Sign in first.", errors: { name: "Required.", summary: "At least 10 characters." }, jobs: [{ error: "This render is not running.", name: "Required." }] };
  frenchMessages(body);
  assert.equal(body.error, "Connectez-vous d’abord.");
  assert.deepEqual(body.errors, { name: "Obligatoire.", summary: "Au moins 10 caractères." });
  assert.equal(body.jobs[0].error, "Ce rendu n’est pas en cours.");
  assert.equal(body.jobs[0].name, "Required.");
  assert.equal(toFrench("Something not in the list."), "Something not in the list.");
});
