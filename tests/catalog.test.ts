import assert from "node:assert/strict";
import test from "node:test";
import { items, pricedItems, estimateSocialCost } from "../src/lib/catalog";

test("catalog has live schedulers and verified pricing models", () => {
  assert.ok(items.length >= 135, `expected >=135 items, got ${items.length}`);
  assert.ok(pricedItems.length >= 24, `expected >=24 priced items, got ${pricedItems.length}`);
});

test("Buffer scales by channels with unlimited users", () => {
  const buf = items.find((i) => i.slug === "buffer")!;
  assert.equal(estimateSocialCost(buf, 10, 1, 2, "annual")!.annualTotalUsd, 1200);
  assert.equal(estimateSocialCost(buf, 10, 12, 2, "annual")!.annualTotalUsd, 1200);
  assert.equal(estimateSocialCost(buf, 5, 2, 1, "monthly")!.monthlyUsd, 60);
});

test("Sprout Social and Hootsuite multiply by seat count", () => {
  const sprout = items.find((i) => i.slug === "sprout-social")!;
  const hoot = items.find((i) => i.slug === "hootsuite")!;
  assert.equal(estimateSocialCost(sprout, 15, 5, 3, "annual")!.annualTotalUsd, 11940);
  assert.equal(estimateSocialCost(hoot, 10, 4, 2, "annual")!.annualTotalUsd, 4752);
});

test("Cloud Campaign & Planable scale by brand/workspace with unlimited users", () => {
  const cc = items.find((i) => i.slug === "cloud-campaign")!;
  const pl = items.find((i) => i.slug === "planable")!;
  assert.equal(estimateSocialCost(cc, 40, 10, 8, "annual")!.monthlyUsd, 286); // 199 + 3*29
  assert.equal(estimateSocialCost(pl, 25, 20, 4, "annual")!.monthlyUsd, 196); // 4*49
});

test("Publer gives every 10th social account free", () => {
  const pub = items.find((i) => i.slug === "publer")!;
  assert.equal(estimateSocialCost(pub, 10, 1, 1, "annual")!.monthlyUsd, 36); // 9 billed
});

test("Open-source schedulers cost $0 license", () => {
  const postiz = items.find((i) => i.slug === "postiz")!;
  assert.equal(estimateSocialCost(postiz, 30, 8, 5, "annual")!.annualTotalUsd, 0);
});
