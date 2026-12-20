import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { items, pricedItems } from "../lib/catalog";
import { buildSocialWorkbook } from "../lib/workbook";
import {
  fetchWindseedUpstream,
  loadDirectoryAccountOverview,
  readCookieValue,
  registerDirectoryAccountRoutes,
} from "../lib/shared-kit/directory-account-routes";
import { isHumanAnalyticsRequest } from "../lib/shared-kit/worker-platform-proxy";
import { discoverOpenSourceSocial, recentDiscovered } from "./discovery";

export const PRODUCT_ID = "queue-snipe-dir";
export const BRAND_NAME = "QueueSnipe";
export const SESSION_COOKIE = "qs_session";
export const PROD_ORIGIN = "https://queuesnipe.windseed.app";

export interface Env {
  ASSETS?: Fetcher;
  DB: D1Database;
  WINDSEED_AUTH?: Fetcher;
  WINDSEED_ACCOUNT_ORIGIN?: string;
  SITE_STAGE?: string;
  INDEXNOW_KEY?: string;
}

const allowedEvents = [
  "directory_visit", "tool_opened", "price_opened", "search_used",
  "compare_added", "compare_opened", "sample_download", "export_download",
  "checkout_started", "vendor_submitted", "claim_clicked", "feedback_sent",
  "pricing_view", "budget_changed", "budget_saved",
] as const;

const metricSchema = z.object({
  eventName: z.enum(allowedEvents),
  targetSlug: z.string().regex(/^[a-z0-9_-]{0,96}$/),
  entryPoint: z.string().regex(/^\/[a-zA-Z0-9/_-]{0,165}$/),
  visitorId: z.string().uuid().optional(),
});

const submissionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  website: z.string().trim().url().refine((u) => u.startsWith("https://"), "HTTPS required"),
  topic: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(10).max(600),
  offer: z.string().trim().max(240).default(""),
  tier: z.enum(["standard", "badge", "featured"]),
});

const presetSchema = z.object({
  label: z.string().trim().min(2).max(80),
  channels: z.number().int().min(1).max(200),
  seats: z.number().int().min(1).max(100),
  brands: z.number().int().min(1).max(100),
  billingCycle: z.enum(["annual", "monthly"]),
  slugs: z.array(z.string().max(80)).min(1).max(3),
});

const feedbackSchema = z
  .object({
    submissionId: z.string().uuid(),
    message: z.string().trim().min(5).max(2500),
    email: z.union([z.string().email().max(254), z.literal("")]).default(""),
    locale: z.string().max(16).default("en"),
    category: z.enum(["bug", "feature_request", "usability", "other"]).default("other"),
    website: z.literal("").default(""),
  })
  .strict();

export function createApi() {
  const app = new Hono<{ Bindings: Env }>();

  app.use("*", async (c, next) => {
    c.header("Cache-Control", "private, no-store");
    c.header("X-Content-Type-Options", "nosniff");
    const originHeader = c.req.header("origin");
    if (c.req.method === "POST" || c.req.method === "DELETE") {
      if (
        (originHeader && originHeader !== new URL(c.req.url).origin) ||
        c.req.header("sec-fetch-site") === "cross-site"
      ) {
        return c.json({ ok: false, error: "Cross-site request rejected" }, 403);
      }
      if (c.req.method === "POST") {
        const mime = c.req.header("content-type")?.split(";", 1)[0].trim().toLowerCase();
        const emptyLogout =
          c.req.path === "/api/account/logout" &&
          !mime &&
          (c.req.header("content-length") ?? "0") === "0";
        if (!emptyLogout && mime !== "application/json") {
          return c.json({ ok: false, error: "Expected JSON body" }, 415);
        }
      }
    }
    await next();
  });

  app.use("*", bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ ok: false, error: "Too large" }, 413) }));
  app.onError((err, c) => {
    console.warn("QueueSnipe API error", c.req.method, c.req.path, err.name);
    return c.json({ ok: false, error: "Service unavailable" }, 503);
  });

  app.get("/api/health", (c) =>
    c.json({ ok: true, productId: PRODUCT_ID, count: items.length, priced: pricedItems.length, verified: "2026-12-20" }),
  );

  app.get("/api/listings", async (c) => {
    if (c.env.SITE_STAGE && c.env.SITE_STAGE !== "local") {
      c.executionCtx.waitUntil(discoverOpenSourceSocial(c.env.DB).catch(() => {}));
    }
    const approved = await c.env.DB.prepare(
      `SELECT id, name, website, topic, summary, offer, tier, approved_at
       FROM directory_submissions WHERE status = 'approved' ORDER BY tier, approved_at DESC LIMIT 30`,
    ).all().catch(() => ({ results: [] }));
    return c.json({ ok: true, count: items.length, priced: pricedItems.length, submissions: approved.results ?? [] });
  });

  app.get("/api/discovery/items", async (c) => {
    if (c.env.SITE_STAGE && c.env.SITE_STAGE !== "local") {
      const existing = await recentDiscovered(c.env.DB);
      if (existing.length === 0) await discoverOpenSourceSocial(c.env.DB).catch(() => {});
      else c.executionCtx.waitUntil(discoverOpenSourceSocial(c.env.DB).catch(() => {}));
    }
    return c.json({ ok: true, items: await recentDiscovered(c.env.DB) });
  });

  app.post("/api/metrics", async (c) => {
    if (!isHumanAnalyticsRequest(c.req.raw, new URL(PROD_ORIGIN).hostname)) return c.json({ ok: true, skipped: true });
    const parsed = metricSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ ok: false, error: "Invalid payload" }, 400);
    const { eventName, targetSlug, entryPoint, visitorId } = parsed.data;
    await c.env.DB.prepare(`INSERT INTO analytics_events (event_name, target_slug, entry_point) VALUES (?, ?, ?)`)
      .bind(eventName, targetSlug, entryPoint).run();
    if (visitorId) {
      await c.env.DB.prepare(
        `INSERT INTO analytics_visitors (visitor_id, visit_count, last_seen_at) VALUES (?, 1, unixepoch())
         ON CONFLICT(visitor_id) DO UPDATE SET visit_count = visit_count + 1, last_seen_at = unixepoch()`,
      ).bind(visitorId).run();
    }
    return c.json({ ok: true });
  });

  app.post("/api/feedback", async (c) => {
    const parsed = feedbackSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ ok: false, error: "Invalid feedback" }, 400);
    const upstream = await fetchWindseedUpstream(c.env, "/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: PRODUCT_ID, ...parsed.data }),
    });
    return upstream.ok ? c.json({ ok: true }) : c.json({ ok: false, error: "Unavailable" }, 502);
  });

  registerDirectoryAccountRoutes(app, {
    productId: PRODUCT_ID,
    brandName: BRAND_NAME,
    sessionCookieName: SESSION_COOKIE,
    proPriceUsd: 19,
    featuredPriceUsd: 34,
  });

  app.get("/api/submissions", async (c) => {
    const token = readCookieValue(c.req.raw, SESSION_COOKIE);
    const overview = await loadDirectoryAccountOverview(c.env, token, PRODUCT_ID);
    if (!overview.loggedIn || !overview.accountId) return c.json({ ok: false, error: "Sign in required" }, 401);
    const res = await c.env.DB.prepare(
      `SELECT id, name, website, topic, tier, status, created_at FROM directory_submissions WHERE account_id = ? ORDER BY created_at DESC LIMIT 20`,
    ).bind(overview.accountId).all();
    return c.json({ ok: true, items: res.results ?? [] });
  });

  app.post("/api/submissions", async (c) => {
    const token = readCookieValue(c.req.raw, SESSION_COOKIE);
    const overview = await loadDirectoryAccountOverview(c.env, token, PRODUCT_ID);
    if (!overview.loggedIn || !overview.accountId || !overview.email) return c.json({ ok: false, error: "Sign in required" }, 401);
    const parsed = submissionSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ ok: false, error: "Invalid submission" }, 400);
    const { name, website, topic, summary, offer, tier } = parsed.data;
    const domain = new URL(website).hostname.replace(/^www\./, "").toLowerCase();
    const id = `sub_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const status = tier === "featured" ? "awaiting_payment" : "pending";
    try {
      await c.env.DB.prepare(
        `INSERT INTO directory_submissions (id, account_id, email, name, website, domain, topic, summary, offer, tier, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(id, overview.accountId, overview.email, name, website, domain, topic, summary, offer, tier, status).run();
    } catch {
      return c.json({ ok: false, error: "Duplicate domain or featured submission exists." }, 409);
    }
    return c.json({ ok: true, id, status, tier });
  });

  app.get("/api/presets", async (c) => {
    const token = readCookieValue(c.req.raw, SESSION_COOKIE);
    const overview = await loadDirectoryAccountOverview(c.env, token, PRODUCT_ID);
    if (!overview.loggedIn || !overview.accountId) return c.json({ ok: false, error: "Sign in required" }, 401);
    const res = await c.env.DB.prepare(
      `SELECT id, label, channels, seats, brands, billing_cycle, slugs_json, updated_at
       FROM budget_presets WHERE account_id = ? ORDER BY updated_at DESC LIMIT 20`,
    ).bind(overview.accountId).all();
    return c.json({ ok: true, items: res.results ?? [] });
  });

  app.post("/api/presets", async (c) => {
    const token = readCookieValue(c.req.raw, SESSION_COOKIE);
    const overview = await loadDirectoryAccountOverview(c.env, token, PRODUCT_ID);
    if (!overview.loggedIn || !overview.accountId) return c.json({ ok: false, error: "Sign in required" }, 401);
    if (!overview.active) return c.json({ ok: false, error: "Unlock Pro ($12) to save cloud presets" }, 403);
    const parsed = presetSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ ok: false, error: "Invalid preset" }, 400);
    const id = `pre_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
    await c.env.DB.prepare(
      `INSERT INTO budget_presets (id, account_id, label, channels, seats, brands, billing_cycle, slugs_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, overview.accountId, parsed.data.label, parsed.data.channels, parsed.data.seats, parsed.data.brands, parsed.data.billingCycle, JSON.stringify(parsed.data.slugs)).run();
    return c.json({ ok: true, id });
  });

  app.get("/api/export/sample", (c) => {
    const bytes = buildSocialWorkbook({
      sampleOnly: true,
      channels: Number(c.req.query("ch") ?? 10),
      seats: Number(c.req.query("seats") ?? 3),
      brands: Number(c.req.query("brands") ?? 2),
      billingCycle: c.req.query("cycle") === "monthly" ? "monthly" : "annual",
    });
    return new Response(bytes as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="queuesnipe-sample-10-tools.xlsx"',
      },
    });
  });

  app.get("/api/export/workbook", async (c) => {
    const token = readCookieValue(c.req.raw, SESSION_COOKIE);
    const overview = await loadDirectoryAccountOverview(c.env, token, PRODUCT_ID);
    if (!overview.loggedIn) return c.json({ ok: false, error: "Sign in required" }, 401);
    if (!overview.active) return c.json({ ok: false, error: "Unlock Pro ($12) to download" }, 403);
    const bytes = buildSocialWorkbook({
      sampleOnly: false,
      channels: Number(c.req.query("ch") ?? 10),
      seats: Number(c.req.query("seats") ?? 3),
      brands: Number(c.req.query("brands") ?? 2),
      billingCycle: c.req.query("cycle") === "monthly" ? "monthly" : "annual",
    });
    return new Response(bytes as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="queuesnipe-full-workbook-2026.xlsx"',
      },
    });
  });

  return app;
}
