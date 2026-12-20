import { isProdHumanBrowser, createUuid } from "./shared-kit/bot-and-behavior";

const PROD_HOST = "queuesnipe.windseed.app";
const GA_ID = "G-L2ZKRC9SKG";
const CLARITY_ID = "wder27n1t7";
let started = false;

export function initTelemetry() {
  if (started || typeof window === "undefined") return;
  if (!isProdHumanBrowser(PROD_HOST)) return;
  started = true;
  const s1 = document.createElement("script");
  s1.async = true;
  s1.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s1);
  const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };
  w.dataLayer = w.dataLayer || [];
  w.gtag = (...a: unknown[]) => { w.dataLayer!.push(a); };
  w.gtag("js", new Date());
  w.gtag("config", GA_ID, { anonymize_ip: true });
  const s2 = document.createElement("script");
  s2.async = true;
  s2.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
  document.head.appendChild(s2);
}

function visitorId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    let v = window.localStorage.getItem("qs_vid");
    if (!v) {
      v = createUuid();
      window.localStorage.setItem("qs_vid", v);
    }
    return v;
  } catch {
    return undefined;
  }
}

export function trackEvent(eventName: string, targetSlug = "") {
  if (typeof window === "undefined") return;
  if (!isProdHumanBrowser(PROD_HOST)) return;
  const entryPoint = window.location.pathname.slice(0, 160) || "/";
  fetch("/api/metrics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventName, targetSlug: targetSlug.slice(0, 90), entryPoint, visitorId: visitorId() }),
  }).catch(() => {});
  fetch("/ph/capture/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      event: eventName,
      distinct_id: visitorId() || "anon",
      properties: { site: "queue-snipe-dir", target: targetSlug, path: entryPoint },
    }),
  }).catch(() => {});
}
