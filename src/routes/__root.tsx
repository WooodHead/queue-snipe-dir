import { useEffect, useState, lazy, Suspense } from "react";
import { HeadContent, Link, Outlet, Scripts, createRootRouteWithContext } from "@tanstack/react-router";
import cssUrl from "../styles/site.css?url";
import { SUPPORTED_LOCALES, LOCALE_DESCRIPTORS, localizePath, buildMultilingualHeadLinks, type SiteLocale } from "../lib/i18n-prefix-seo";
import { labels, preloadLocale, registerLocaleDict } from "../lib/labels";
import { initTelemetry, trackEvent } from "../lib/telemetry";
import { Missing } from "../components/missing";

const FeedbackModal = lazy(() => import("../components/feedback").then((m) => ({ default: m.FeedbackModal })));

interface RouterContext { getLocale: () => SiteLocale; }

export const Route = createRootRouteWithContext<RouterContext>()({
  loader: async ({ context }) => {
    const locale = context.getLocale();
    const dict = await preloadLocale(locale);
    return { locale, dict };
  },
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? "en";
    const t = loaderData?.dict ?? labels(locale);
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: t.siteTitle },
        { name: "description", content: t.siteDesc },
      ],
      links: [{ rel: "stylesheet", href: cssUrl }, ...buildMultilingualHeadLinks("https://queuesnipe.windseed.app", "/", locale)],
    };
  },
  notFoundComponent: Missing,
  component: RootLayout,
});

function RootLayout() {
  const { locale, dict } = Route.useLoaderData();
  registerLocaleDict(locale, dict);
  const t = dict;
  const [fbOpen, setFbOpen] = useState(false);

  useEffect(() => {
    initTelemetry();
    trackEvent("directory_visit", locale);
  }, [locale]);

  const langHref = (target: SiteLocale) =>
    typeof window === "undefined" ? localizePath("/", target) : localizePath(window.location.pathname, target);

  return (
    <html lang={LOCALE_DESCRIPTORS[locale].htmlLang}>
      <head><HeadContent /></head>
      <body>
        <header className="qs-header">
          <div className="qs-header-in">
            <Link to="/" className="qs-brand">
              <span className="qs-mark" aria-hidden="true">QS</span>
              <span>QueueSnipe</span>
            </Link>
            <nav className="qs-nav" aria-label="Primary">
              <Link to="/">{t.navAll}</Link>
              <Link to="/$" params={{ _splat: "compare" }}>{t.navCompare}</Link>
              <Link to="/$" params={{ _splat: "budget" }}>{t.navCliffs}</Link>
              <Link to="/$" params={{ _splat: "guides" }}>{t.navGuides}</Link>
              <Link to="/$" params={{ _splat: "pricing" }}>{t.navPricing}</Link>
              <Link to="/$" params={{ _splat: "submit" }}>{t.navSubmit}</Link>
              <Link to="/$" params={{ _splat: "account" }}>{t.navAccount}</Link>
            </nav>
            <details className="qs-langs">
              <summary>{LOCALE_DESCRIPTORS[locale].nativeLabel}</summary>
              <div>
                {SUPPORTED_LOCALES.map((loc) => (
                  <a key={loc} href={langHref(loc)}>{LOCALE_DESCRIPTORS[loc].nativeLabel}</a>
                ))}
              </div>
            </details>
          </div>
        </header>
        <Outlet />
        <footer className="qs-footer">
          <div className="qs-footer-in">
            <p style={{ maxWidth: 680, margin: 0 }}>{t.footerNote}</p>
            <div className="qs-footer-links">
              <Link to="/$" params={{ _splat: "privacy" }}>{t.footerPrivacy}</Link>
              <Link to="/$" params={{ _splat: "terms" }}>{t.footerTerms}</Link>
              <Link to="/$" params={{ _splat: "refund" }}>{t.footerRefund}</Link>
              <Link to="/$" params={{ _splat: "media-credits" }}>{t.footerCredits}</Link>
              <button type="button" className="qs-inline-btn" onClick={() => setFbOpen(true)}>{t.feedbackBtn}</button>
            </div>
          </div>
        </footer>
        {fbOpen && <Suspense fallback={null}><FeedbackModal locale={locale} onClose={() => setFbOpen(false)} /></Suspense>}
        <Scripts />
      </body>
    </html>
  );
}
