import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateProduct } from "../src/catalogue.ts";

test("every starting product is valid", () => {
  const { products } = JSON.parse(fs.readFileSync(new URL("../../content/catalogue.json", import.meta.url), "utf8"));
  for (const p of products) {
    const r = validateProduct(p);
    assert.ok("product" in r, `${p.slug}: ${JSON.stringify("errors" in r && r.errors)}`);
    assert.deepEqual(r.product, p, `${p.slug} changes when validated`);
  }
});

test("standard products need a price, quote products drop one", () => {
  const base = { slug: "x-door", name: "X door", category: "sliding", drawing: "sliding", summary: "A summary here.", description: "A description here.", specs: [], industries: [] };
  assert.ok("errors" in validateProduct({ ...base, purchase: "standard" }));
  const q = validateProduct({ ...base, purchase: "quote", priceMinor: 500 });
  assert.ok("product" in q && q.product.priceMinor === undefined);
});

test("rejects bad slugs, unknown categories and outside media paths", () => {
  const r = validateProduct({ slug: "Bad Slug", name: "N", category: "spaceships", purchase: "quote", photos: [{ asset: "a", src: "https://evil.example/x.webp" }] });
  assert.ok("errors" in r);
  assert.ok(r.errors.slug && r.errors.category && r.errors["photos.0"]);
});

test("keeps French text, drops blank French fields, checks their length", () => {
  const base = { slug: "x-door", name: "X door", category: "sliding", drawing: "sliding", purchase: "quote", summary: "A summary here.", description: "A description here.", industries: [] };
  const r = validateProduct({ ...base, nameFr: "Porte X", summaryFr: " ", descriptionFr: "Une description ici.", specs: [{ label: "Leaves", value: "2", labelFr: "Vantaux", valueFr: "" }] });
  assert.ok("product" in r);
  assert.equal(r.product.nameFr, "Porte X");
  assert.equal(r.product.summaryFr, undefined);
  assert.equal(r.product.descriptionFr, "Une description ici.");
  assert.deepEqual(r.product.specs, [{ label: "Leaves", value: "2", labelFr: "Vantaux" }]);
  const bad = validateProduct({ ...base, specs: [], summaryFr: "Court" });
  assert.ok("errors" in bad && bad.errors.summaryFr);
});
