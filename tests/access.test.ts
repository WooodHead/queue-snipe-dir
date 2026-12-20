import assert from "node:assert/strict";
import test from "node:test";
import { createApi, type Env } from "../src/worker/api";

const mockEnv = {
  SITE_STAGE: "local",
  WINDSEED_ACCOUNT_ORIGIN: "https://windseed.app",
  DB: { prepare() { return { bind() { return this; }, async all() { return { results: [] }; }, async run() { return { success: true }; } }; } },
} as unknown as Env;

test("rejects cross-site POST and accepts empty sign-out POST", async () => {
  const api = createApi();
  const xsite = await api.request("https://queuesnipe.windseed.app/api/metrics", {
    method: "POST",
    headers: { origin: "https://evil.example", "content-type": "application/json" },
    body: JSON.stringify({}),
  }, mockEnv);
  assert.equal(xsite.status, 403);
  const out = await api.request("https://queuesnipe.windseed.app/api/account/logout", { method: "POST" }, mockEnv);
  assert.equal(out.status, 200);
});

test("gates guest checkout and full workbook with 401", async () => {
  const api = createApi();
  const ck = await api.request("https://queuesnipe.windseed.app/api/account/checkout", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ planSlug: "pro" }),
  }, mockEnv);
  assert.equal(ck.status, 401);
  assert.equal((await api.request("https://queuesnipe.windseed.app/api/export/workbook", {}, mockEnv)).status, 401);
  assert.equal((await api.request("https://queuesnipe.windseed.app/api/export/sample", {}, mockEnv)).status, 200);
});
