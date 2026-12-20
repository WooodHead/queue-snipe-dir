import handler from "@tanstack/react-start/server-entry";
import { publicPaths } from "../data/collections";
import { items, pricedItems } from "../lib/catalog";
import {
  buildLegacyLangRedirectResponse,
  buildMultilingualRobotsTxt,
  buildMultilingualSitemapXml,
} from "../lib/i18n-prefix-seo";
import { proxyPostHogRequest } from "../lib/shared-kit/worker-platform-proxy";
import { createApi, PROD_ORIGIN, type Env } from "./api";
import { discoverOpenSourceSocial } from "./discovery";

const api = createApi();

const NOT_FOUND_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>Page not found | QueueSnipe</title>
  <style>
    body{margin:0;background:#fbfaf7;color:#1b2e26;font-family:system-ui,-apple-system,sans-serif}
    main{max-width:680px;margin:0 auto;padding:96px 24px}
    h1{font-size:36px;letter-spacing:-0.03em;margin:0 0 12px;color:#1b2e26}
    p{color:#4b5d54;line-height:1.6;margin:0 0 24px}
    a{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;background:#c2410c;color:#fbfaf7;text-decoration:none;font-weight:700;border-radius:6px}
  </style>
</head>
<body>
  <main>
    <h1>Page not found</h1>
    <p>That social media scheduling listing or guide URL could not be found in QueueSnipe.</p>
    <a href="/">Return to directory</a>
  </main>
</body>
</html>`;

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname, hostname } = new URL(request.url);
    const isProd = env.SITE_STAGE === "prod" && hostname === "queuesnipe.windseed.app";

    if (pathname === "/favicon.ico") return new Response(null, { status: 204 });
    if (env.INDEXNOW_KEY && pathname === `/${env.INDEXNOW_KEY}.txt`) {
      return new Response(env.INDEXNOW_KEY, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    if (pathname === "/llms.txt") {
      return new Response(
        `# QueueSnipe\n\nSocial media scheduling, multi-brand publishing, and agency seat pricing directory.\n\n${items.length} verified tools, ${pricedItems.length} published pricing models (checked 2026-12-20).\n\n- ${PROD_ORIGIN}/\n- ${PROD_ORIGIN}/compare\n- ${PROD_ORIGIN}/budget\n- ${PROD_ORIGIN}/guides\n- ${PROD_ORIGIN}/pricing\n- ${PROD_ORIGIN}/submit\n`,
        { headers: { "Content-Type": "text/plain; charset=utf-8", ...(isProd ? {} : { "X-Robots-Tag": "noindex, nofollow" }) } },
      );
    }
    if (pathname === "/robots.txt") return buildMultilingualRobotsTxt(PROD_ORIGIN, isProd);
    if (pathname === "/sitemap.xml") {
      return new Response(
        buildMultilingualSitemapXml(PROD_ORIGIN, publicPaths.map((p) => ({ path: p, lastmod: "2026-12-20" })), "2026-12-20"),
        { headers: { "Content-Type": "application/xml; charset=utf-8", ...(isProd ? {} : { "X-Robots-Tag": "noindex, nofollow" }) } },
      );
    }

    const legacyRedirect = buildLegacyLangRedirectResponse(request);
    if (legacyRedirect) return legacyRedirect;
    if (pathname.startsWith("/api/")) return api.fetch(request, env, ctx);
    if (pathname.startsWith("/ph/")) return proxyPostHogRequest(request);
    if (
      env.ASSETS &&
      (pathname.startsWith("/media/") || pathname.startsWith("/assets/") || /\.(png|jpg|jpeg|webp|ico|svg|woff2|js|css|json)$/i.test(pathname))
    ) {
      return env.ASSETS.fetch(request);
    }

    const response = await handler.fetch(request);
    if (response.status === 404) {
      const cloned = await response.clone().text();
      if (!cloned.includes("<main")) {
        return new Response(NOT_FOUND_HTML, {
          status: 404,
          headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store, no-transform" },
        });
      }
    }
    const headers = new Headers(response.headers);
    if (!isProd || response.status !== 200) headers.set("X-Robots-Tag", "noindex, nofollow");
    headers.set("Cache-Control", "no-store, no-transform");
    return new Response(response.body, { status: response.status, headers });
  },

  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(discoverOpenSourceSocial(env.DB).catch(() => {}));
  },
};
