import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { createLocaleRouterRewrite, extractLocaleFromPathname, type SiteLocale } from "./lib/i18n-prefix-seo";
import { Missing } from "./components/missing";

export function getRouter() {
  let activeLocale: SiteLocale = "en";
  return createRouter({
    routeTree,
    context: { getLocale: () => activeLocale },
    scrollRestoration: true,
    scrollRestorationBehavior: "instant",
    notFoundMode: "root",
    defaultNotFoundComponent: Missing,
    rewrite: createLocaleRouterRewrite(
      () => activeLocale,
      (locale) => { activeLocale = locale; },
    ),
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  });
}

export { extractLocaleFromPathname };

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
