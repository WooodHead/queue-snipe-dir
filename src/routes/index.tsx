import { createFileRoute } from "@tanstack/react-router";
import { Directory } from "../components/directory";
import { preloadLocale } from "../lib/labels";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const locale = context.getLocale();
    await preloadLocale(locale);
    return { locale };
  },
  component: () => {
    const { locale } = Route.useLoaderData();
    return <Directory locale={locale} />;
  },
});
