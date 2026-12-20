import { lazy, Suspense } from "react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { items } from "../lib/catalog";
import { preloadLocale } from "../lib/labels";
import type { GuideDoc } from "../components/pages";

const Detail = lazy(() => import("../components/subpages").then((m) => ({ default: m.Detail })));
const Compare = lazy(() => import("../components/subpages").then((m) => ({ default: m.Compare })));
const CliffIndex = lazy(() => import("../components/subpages").then((m) => ({ default: m.CliffIndex })));
const GuidesIndex = lazy(() => import("../components/pages").then((m) => ({ default: m.GuidesIndex })));
const GuideView = lazy(() => import("../components/pages").then((m) => ({ default: m.GuideView })));
const PricingPage = lazy(() => import("../components/pages").then((m) => ({ default: m.PricingPage })));
const SubmitPage = lazy(() => import("../components/pages").then((m) => ({ default: m.SubmitPage })));
const AccountPage = lazy(() => import("../components/pages").then((m) => ({ default: m.AccountPage })));
const PolicyPage = lazy(() => import("../components/pages").then((m) => ({ default: m.PolicyPage })));
const CreditsPage = lazy(() => import("../components/pages").then((m) => ({ default: m.CreditsPage })));

const guideModules = import.meta.glob("../data/guides/*.json");

export const Route = createFileRoute("/$")({
  loader: async ({ params, context }) => {
    const locale = context.getLocale();
    await preloadLocale(locale);
    const splat = (params._splat ?? "").replace(/^\/+|\/+$/g, "");
    const cols = await import("../data/collections");

    if (splat.startsWith("tools/")) {
      const slug = splat.slice(6);
      if (!items.some((i) => i.slug === slug)) throw notFound({ routeId: "/$" });
      return { kind: "detail" as const, locale, slug };
    }
    if (splat === "compare") return { kind: "compare" as const, locale, pairs: cols.comparisonPairs, pairSlug: "" };
    if (splat.startsWith("compare/")) {
      const ps = splat.slice(8);
      if (!cols.comparisonPairs.some((p) => p.slug === ps)) throw notFound({ routeId: "/$" });
      return { kind: "compare" as const, locale, pairs: cols.comparisonPairs, pairSlug: ps };
    }
    if (splat === "budget") return { kind: "budget" as const, locale, scenarios: cols.cliffScenarios, focusSlug: "" };
    if (splat.startsWith("budget/")) {
      const bs = splat.slice(7);
      if (!cols.cliffScenarios.some((s) => s.slug === bs)) throw notFound({ routeId: "/$" });
      return { kind: "budget" as const, locale, scenarios: cols.cliffScenarios, focusSlug: bs };
    }
    if (splat === "guides") return { kind: "guides" as const, locale, metas: cols.guideMetas };
    if (splat.startsWith("guides/")) {
      const gs = splat.slice(7);
      if (!cols.guideMetas.some((g) => g.slug === gs)) throw notFound({ routeId: "/$" });
      const preferLang = locale === "zh" || locale === "zh-tw" ? "zh" : "en";
      const loader = guideModules[`../data/guides/${gs}.${preferLang}.json`] ?? guideModules[`../data/guides/${gs}.en.json`];
      if (!loader) throw notFound({ routeId: "/$" });
      const mod = (await loader()) as { default: GuideDoc };
      return { kind: "guide" as const, locale, guide: mod.default };
    }
    if (splat === "pricing" || splat === "export") return { kind: "pricing" as const, locale };
    if (splat === "submit") return { kind: "submit" as const, locale };
    if (splat === "account") return { kind: "account" as const, locale };
    if (splat === "privacy" || splat === "terms" || splat === "refund") {
      return { kind: "policy" as const, locale, policy: splat as "privacy" | "terms" | "refund" };
    }
    if (splat === "media-credits") {
      const mod = (await import("../data/media-credits.json")) as {
        default: Array<{ slug: string; name: string; sourceUrl: string; hasLogo: boolean; previewSource: string }>;
      };
      return { kind: "credits" as const, locale, rows: mod.default };
    }
    throw notFound({ routeId: "/$" });
  },
  component: DynamicView,
});

function DynamicView() {
  const data = Route.useLoaderData();
  return (
    <Suspense fallback={<main className="qs-wrap"><p className="qs-muted">Loading…</p></main>}>
      {data.kind === "detail" && (() => {
        const item = items.find((i) => i.slug === data.slug);
        return item ? <Detail item={item} locale={data.locale} /> : null;
      })()}
      {data.kind === "compare" && <Compare locale={data.locale} pairs={data.pairs} pairSlug={data.pairSlug} />}
      {data.kind === "budget" && <CliffIndex locale={data.locale} scenarios={data.scenarios} focusSlug={data.focusSlug} />}
      {data.kind === "guides" && <GuidesIndex locale={data.locale} metas={data.metas} />}
      {data.kind === "guide" && <GuideView locale={data.locale} guide={data.guide} />}
      {data.kind === "pricing" && <PricingPage locale={data.locale} />}
      {data.kind === "submit" && <SubmitPage locale={data.locale} />}
      {data.kind === "account" && <AccountPage locale={data.locale} />}
      {data.kind === "policy" && <PolicyPage locale={data.locale} kind={data.policy} />}
      {data.kind === "credits" && <CreditsPage locale={data.locale} rows={data.rows} />}
    </Suspense>
  );
}
