import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const mode = process.argv[2] || "verify";
const runner = fileURLToPath(new URL("../../directory-sites-docs/shared/site-verify-runner.mjs", import.meta.url));
const pw = fileURLToPath(new URL("../node_modules/playwright-core", import.meta.url));
const origin = process.env.SITE_ORIGIN || "https://queuesnipe.windseed.app";

const opts =
  mode === "integration"
    ? ["--search-term", "Buffer", "--card-selector", "article.qs-card", "--compare-btn", "Compare", "--compare-bar", "Compare (2)", "--extra-route", "/tools/buffer", "--notfound-link", "Return to directory", "--playwright-path", pw]
    : ["--product-id", "queue-snipe-dir", "--brand", "QueueSnipe", "--routes", "/,/zh,/ja,/de,/compare,/compare/buffer-vs-hootsuite,/budget,/budget/sprout-5-seats-vs-buffer-15-ch,/guides,/guides/social-scheduler-pricing-models-2026,/pricing,/export,/submit,/account,/privacy,/terms,/refund,/media-credits,/tools/buffer,/tools/hootsuite,/tools/metricool,/tools/postiz"];

const result = spawnSync(process.execPath, [runner, mode, "--origin", origin, ...opts, ...process.argv.slice(3)], { stdio: "inherit" });
process.exit(result.status ?? 1);
