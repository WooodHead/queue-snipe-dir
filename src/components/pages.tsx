import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { localizePath, type SiteLocale } from "../lib/i18n-prefix-seo";
import { labels } from "../lib/labels";
import { buildWindseedGoogleLoginUrl, createWindseedAccountHook } from "../lib/shared-kit/directory-account-client";
import { trackEvent } from "../lib/telemetry";
import type { GuideMeta } from "../data/collections";

const PROD_ORIGIN = "https://queuesnipe.windseed.app";
const useAccount = createWindseedAccountHook("queue-snipe-dir", PROD_ORIGIN);

function loginHref(windseedOrigin: string, path: string, locale: SiteLocale): string {
  const origin = typeof window !== "undefined" ? window.location.origin : PROD_ORIGIN;
  return buildWindseedGoogleLoginUrl("queue-snipe-dir", windseedOrigin, PROD_ORIGIN, `${origin}${localizePath(path, locale)}`);
}

export interface GuideTable { title: string; headers: string[]; rows: string[][]; }
export interface GuideDoc {
  slug: string; title: string; summary: string; updatedAt: string; readMinutes: number; intro: string;
  sections: Array<{ heading: string; paragraphs: string[]; bullets?: string[] }>;
  tables: GuideTable[];
  caseStudy: { title: string; summary: string; steps: string[] };
  faqs: Array<{ q: string; a: string }>;
  sources: Array<{ label: string; url: string }>;
}

export function GuidesIndex({ locale, metas }: { locale: SiteLocale; metas: GuideMeta[] }) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  return (
    <main className="qs-wrap">
      <Link to="/" className="qs-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{t.guidesPageTitle}</h1>
      <p className="qs-lead">{t.guidesPageSub}</p>
      <div className="qs-grid qs-mt" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        {metas.map((g) => (
          <Link key={g.slug} to="/$" params={{ _splat: `guides/${g.slug}` }} className="qs-card" style={{ textDecoration: "none" }}>
            <h3 style={{ margin: 0, fontSize: 18 }}>{isZh ? g.titleZh : g.title}</h3>
            <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>{isZh ? g.summaryZh : g.summary}</p>
            <p className="qs-mono" style={{ margin: "auto 0 0", fontSize: 12 }}>{g.readMinutes} {t.guidesReadMin} · {g.updatedAt}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}

export function GuideView({ locale, guide }: { locale: SiteLocale; guide: GuideDoc }) {
  const t = labels(locale);
  return (
    <main className="qs-wrap" style={{ maxWidth: 880 }}>
      <Link to="/$" params={{ _splat: "guides" }} className="qs-back">← {t.guidesBack}</Link>
      <h1 style={{ margin: "0 0 12px", fontSize: "clamp(28px,3.8vw,42px)" }}>{guide.title}</h1>
      <p className="qs-lead">{guide.summary}</p>
      <p className="qs-muted qs-mono" style={{ marginTop: 10 }}>{guide.readMinutes} {t.guidesReadMin} · {guide.updatedAt}</p>
      <p style={{ marginTop: 24 }}>{guide.intro}</p>

      {guide.sections.map((sec) => (
        <section className="qs-section" key={sec.heading}>
          <h2>{sec.heading}</h2>
          {sec.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          {sec.bullets && sec.bullets.length > 0 && <ul className="qs-list">{sec.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>}
        </section>
      ))}

      {guide.tables.length > 0 && (
        <section className="qs-section">
          <h2>{t.keyTables}</h2>
          {guide.tables.map((tbl) => (
            <div className="qs-table-wrap" key={tbl.title}>
              <h3>{tbl.title}</h3>
              <table>
                <thead><tr>{tbl.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>{tbl.rows.map((r, ri) => <tr key={ri}>{r.map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>)}</tbody>
              </table>
            </div>
          ))}
        </section>
      )}

      <section className="qs-section qs-case">
        <h2 style={{ marginTop: 0 }}>{guide.caseStudy.title}</h2>
        <p>{guide.caseStudy.summary}</p>
        <ol className="qs-list">{guide.caseStudy.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      </section>

      <section className="qs-section">
        <h2>{t.faqTitle}</h2>
        {guide.faqs.map((f) => (
          <div key={f.q} style={{ marginBottom: 18 }}>
            <h3 style={{ margin: "0 0 6px", fontSize: 17 }}>{f.q}</h3>
            <p style={{ margin: 0, color: "var(--muted)" }}>{f.a}</p>
          </div>
        ))}
      </section>

      <section className="qs-section">
        <h2>{t.sourcesTitle}</h2>
        <ul className="qs-list">
          {guide.sources.map((src) => (
            <li key={src.url}><a href={src.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--terra)" }}>{src.label}</a></li>
          ))}
        </ul>
      </section>
      <p className="qs-disclaimer">{t.detailDisclaimer}</p>
    </main>
  );
}

export function PricingPage({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const { account, startCheckout } = useAccount();
  const [msg, setMsg] = useState("");
  const [busyPlan, setBusyPlan] = useState<"pro" | "featured" | null>(null);

  // 与线上账户目录精确一致：Pro $12 享 75 折 -> $9；Featured $29 享 7 折 -> $20.30
  const proRegular = 12;
  const proSale = "9";
  const featuredRegular = 29;
  const featuredSale = "20.30";
  const allAccessUrl = "https://windseed.app/pricing?from=queue-snipe-dir";

  useEffect(() => { trackEvent("pricing_view", "pricing"); }, []);

  // 免前置登录直接发起收银台结账
  const handleBuy = async (plan: "pro" | "featured") => {
    setBusyPlan(plan); setMsg(""); trackEvent("checkout_started", plan);
    const res = await startCheckout(plan);
    if (!res.ok) { setMsg(res.error ?? "Checkout unavailable right now."); setBusyPlan(null); }
  };

  const zh = locale === "zh" || locale === "zh-tw";

  return (
    <main className="qs-wrap">
      <Link to="/" className="qs-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{t.pricingTitle}</h1>
      <p className="qs-lead">{t.pricingSub}</p>

      {/* 未登录用户保留次级 Google 登录入口，便于已购用户恢复权限 */}
      {!account.loggedIn && (
        <section className="qs-signin-strip">
          <span>
            {zh
              ? "已有 Pro？使用 Google 登录恢复下载权限；新买家可直接免登录结账。"
              : "Already own Pro? Sign in with Google to restore access. New buyers can check out directly below."}
          </span>
          <a href={loginHref(account.windseedOrigin, "/pricing", locale)} className="qs-btn-outline" style={{ whiteSpace: "nowrap" }}>
            {t.googleSignIn}
          </a>
        </section>
      )}

      <div className="qs-pricing-grid">
        <div className="qs-tier">
          <div className="qs-tier-head">
            <span className="qs-tier-tag">{t.tierFreeTag}</span>
          </div>
          <div className="qs-price-row">
            <div className="qs-tier-price qs-mono">$0</div>
          </div>
          <p className="qs-tier-sub">{t.tierFreeSub}</p>
          <ul><li>{t.tierFreeF1}</li><li>{t.tierFreeF2}</li><li>{t.tierFreeF3}</li></ul>
          <div className="qs-tier-foot">
            <a href="/api/export/sample" className="qs-btn-outline" onClick={() => trackEvent("sample_download", "pricing")}>{t.tierFreeBtn}</a>
          </div>
        </div>

        {/* Pro 套餐：$12 划线 -> $9（WELCOME25 自动套用 75 折） */}
        <div className="qs-tier qs-tier-pro">
          <div className="qs-tier-head">
            <span className="qs-tier-tag">{zh ? "Pro 完整工作簿" : "Pro Workbook"}</span>
            <span className="qs-promo-pill qs-mono">WELCOME25 · 25% OFF</span>
          </div>
          <div className="qs-price-row">
            <div className="qs-tier-price qs-mono">${proSale}</div>
            <span className="qs-tier-strike qs-mono">${proRegular}</span>
          </div>
          <p className="qs-tier-sub">
            {zh
              ? "一次买断 · 自动套用 WELCOME25 · 免登录直达收银台"
              : "One-time · WELCOME25 auto-applied · No sign-in needed before checkout"}
          </p>
          <ul><li>{t.tierProF1}</li><li>{t.tierProF2}</li><li>{t.tierProF3}</li><li>{t.tierProF4}</li></ul>
          <div className="qs-tier-foot">
            {account.active ? (
              <a href="/api/export/workbook" className="qs-btn-primary" onClick={() => trackEvent("export_download", "pro")}>{t.tierProDownloadBtn}</a>
            ) : (
              <button type="button" className="qs-btn-primary" disabled={busyPlan === "pro"} onClick={() => handleBuy("pro")}>
                {busyPlan === "pro"
                  ? (zh ? "正在前往结账..." : "Opening checkout...")
                  : (zh ? `买断 Pro 工作簿 ($${proSale})` : `Unlock Pro — $${proSale}`)}
              </button>
            )}
            <p className="qs-tier-guarantee">
              {zh
                ? "14 天全额退款保障 · 免登录即付"
                : "14-day refund guarantee · No sign-in needed before checkout"}
            </p>
          </div>
        </div>

        {/* 厂商优先精选：$29 划线 -> $20.30（FOUNDER30 自动套用 7 折） */}
        <div className="qs-tier">
          <div className="qs-tier-head">
            <span className="qs-tier-tag">{zh ? "厂商优先精选" : "Featured Listing"}</span>
            <span className="qs-promo-pill qs-mono">FOUNDER30 · 30% OFF</span>
          </div>
          <div className="qs-price-row">
            <div className="qs-tier-price qs-mono">${featuredSale}</div>
            <span className="qs-tier-strike qs-mono">${featuredRegular}</span>
          </div>
          <p className="qs-tier-sub">
            {zh
              ? "一次买断 · 自动套用 FOUNDER30 · 免登录直接付款"
              : "One-time · FOUNDER30 auto-applied · No sign-in needed before checkout"}
          </p>
          <ul><li>{t.tierVendorF1}</li><li>{t.tierVendorF2}</li><li>{t.tierVendorF3}</li></ul>
          <div className="qs-tier-foot">
            {account.featuredActive ? (
              <Link to="/$" params={{ _splat: "submit" }} className="qs-btn-outline">
                {zh ? "已购优先精选 · 提交产品" : "Featured Active · Submit Tool"}
              </Link>
            ) : (
              <button type="button" className="qs-btn-outline" disabled={busyPlan === "featured"} onClick={() => handleBuy("featured")}>
                {busyPlan === "featured"
                  ? (zh ? "正在前往结账..." : "Opening checkout...")
                  : (zh ? `开通优先精选 ($${featuredSale})` : `Get Featured — $${featuredSale}`)}
              </button>
            )}
            <p className="qs-tier-guarantee">
              {zh
                ? "14 天全额退款保障 · 48 小时 B2B 加急审核"
                : "14-day refund guarantee · 48-hour priority B2B review"}
            </p>
          </div>
        </div>
      </div>

      {msg && <p className="qs-mt" role="alert" style={{ color: "#9f1239", fontWeight: 600 }}>{msg}</p>}

      {/* 无边框纯底色 WindSeed 全站会员横幅 */}
      <section className="qs-allaccess">
        <div className="qs-allaccess-copy">
          <div className="qs-tier-head" style={{ justifyContent: "flex-start" }}>
            <span className="qs-tier-tag">{zh ? "WindSeed 全站通用会员" : "WindSeed All-Access Membership"}</span>
            <span className="qs-promo-pill qs-mono">{zh ? "省 57% · WELCOME25" : "Save 57% · WELCOME25"}</span>
          </div>
          <h2>
            {zh
              ? "WindSeed All-Access Membership — $6.19/mo（年付结账套用 WELCOME25）"
              : "WindSeed All-Access Membership — $6.19/mo billed yearly with WELCOME25"}
          </h2>
          <p>
            {zh
              ? "原价 $99/yr · 省 57% · 一次解锁 128 款总价值 $2,548 的 Pro 产品，包含 QueueSnipe Pro 及全线比价目录与商务工具。"
              : "$99/yr regular · Save 57% · unlocks 128 Pro products worth $2,548, including QueueSnipe Pro and every WindSeed procurement directory."}
          </p>
        </div>
        <a href={allAccessUrl} target="_blank" rel="noopener noreferrer" className="qs-btn-primary" style={{ whiteSpace: "nowrap" }}>
          {zh ? "查看全站会员 ($6.19/mo)" : "Get All-Access — $6.19/mo"}
        </a>
      </section>

      <p className="qs-disclaimer">{t.detailDisclaimer}</p>
    </main>
  );
}

export function SubmitPage({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const { account, startCheckout } = useAccount();
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [topic, setTopic] = useState("Agency inbox & approval");
  const [summary, setSummary] = useState("");
  const [tier, setTier] = useState<"standard" | "featured">("standard");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!account.loggedIn) { window.location.href = loginHref(account.windseedOrigin, "/submit", locale); return; }
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, website, topic, summary, tier, offer: "" }),
      });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; id?: string; error?: string };
      if (!r.ok || !d.ok) { setMsg(d.error ?? "Submission failed."); return; }
      trackEvent("vendor_submitted", tier);
      if (tier === "featured" && d.id) {
        const ck = await startCheckout("featured", d.id);
        if (!ck.ok) setMsg(ck.error ?? "Saved, but checkout could not start.");
        return;
      }
      setMsg("Submitted to the editorial review queue.");
      setName(""); setWebsite(""); setSummary("");
    } finally { setBusy(false); }
  };

  return (
    <main className="qs-wrap">
      <Link to="/" className="qs-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{t.submitTitle}</h1>
      <p className="qs-lead">{t.submitSub}</p>
      {!account.loggedIn && <div className="qs-mt"><a href={loginHref(account.windseedOrigin, "/submit", locale)} className="qs-btn-primary">{t.googleSignIn}</a></div>}
      <form className="qs-form" onSubmit={onSubmit}>
        <div className="qs-field"><label htmlFor="qs-name">{t.submitName}</label><input id="qs-name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="qs-field"><label htmlFor="qs-web">{t.submitWebsite}</label><input id="qs-web" type="url" required placeholder="https://" value={website} onChange={(e) => setWebsite(e.target.value)} /></div>
        <div className="qs-field"><label htmlFor="qs-topic">{t.submitTopic}</label><input id="qs-topic" required value={topic} onChange={(e) => setTopic(e.target.value)} /></div>
        <div className="qs-field"><label htmlFor="qs-sum">{t.submitSummary}</label><textarea id="qs-sum" required minLength={10} value={summary} onChange={(e) => setSummary(e.target.value)} /></div>
        <div className="qs-seg" role="group">
          <button type="button" className={tier === "standard" ? "is-on" : ""} onClick={() => setTier("standard")}>{t.submitTierFree}</button>
          <button type="button" className={tier === "featured" ? "is-on" : ""} onClick={() => setTier("featured")}>{t.submitTierPaid}</button>
        </div>
        <button type="submit" className="qs-btn-primary" disabled={busy}>{t.submitBtn}</button>
        {msg && <p role="status" style={{ margin: 0, fontWeight: 600 }}>{msg}</p>}
      </form>
    </main>
  );
}

interface PresetRow { id: string; label: string; channels: number; seats: number; brands: number; billing_cycle: string; }
interface SubmissionRow { id: string; name: string; website: string; tier: string; status: string; }

export function AccountPage({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const { account, signOut, startCheckout } = useAccount();
  const [presets, setPresets] = useState<PresetRow[]>([]);
  const [subs, setSubs] = useState<SubmissionRow[]>([]);
  const [label, setLabel] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!account.loggedIn) return;
    fetch("/api/presets").then((r) => (r.ok ? r.json() : null)).then((d: unknown) => { const rows = (d as { items?: PresetRow[] } | null)?.items; if (rows) setPresets(rows); }).catch(() => {});
    fetch("/api/submissions").then((r) => (r.ok ? r.json() : null)).then((d: unknown) => { const rows = (d as { items?: SubmissionRow[] } | null)?.items; if (rows) setSubs(rows); }).catch(() => {});
  }, [account.loggedIn]);

  const savePreset = async (e: FormEvent) => {
    e.preventDefault(); setMsg("");
    const r = await fetch("/api/presets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, channels: 10, seats: 3, brands: 2, billingCycle: "annual", slugs: ["buffer", "hootsuite"] }),
    });
    const d = (await r.json().catch(() => ({}))) as { ok?: boolean; id?: string; error?: string };
    if (!r.ok || !d.ok) { setMsg(d.error ?? "Unable to save preset."); return; }
    trackEvent("budget_saved", "preset");
    setLabel("");
    setPresets((prev) => [{ id: d.id ?? String(Date.now()), label, channels: 10, seats: 3, brands: 2, billing_cycle: "annual" }, ...prev]);
  };

  return (
    <main className="qs-wrap">
      <Link to="/" className="qs-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{t.accountTitle}</h1>
      <p className="qs-lead">{t.accountSub}</p>
      {!account.loggedIn ? (
        <div className="qs-card qs-mt" style={{ maxWidth: 540 }}>
          <p style={{ margin: 0 }}>{t.accountSignInHint}</p>
          <a href={loginHref(account.windseedOrigin, "/account", locale)} className="qs-btn-primary" style={{ alignSelf: "start" }}>{t.googleSignIn}</a>
        </div>
      ) : (
        <div className="qs-mt" style={{ display: "grid", gap: 24 }}>
          <div className="qs-card" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
            <div><strong>{account.email}</strong><p className="qs-muted" style={{ margin: "4px 0 0" }}>{account.active ? "Full Workbook unlocked" : "Free sample tier"}</p></div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {account.active ? (
                <a href="/api/export/workbook" className="qs-btn-primary">{t.accountDownloadPro}</a>
              ) : (
                <button type="button" className="qs-btn-primary" onClick={async () => { const res = await startCheckout("pro"); if (!res.ok) setMsg(res.error ?? "Checkout unavailable."); }}>{t.accountBuyPro}</button>
              )}
              <button type="button" className="qs-btn-outline" onClick={() => signOut()}>{t.signOut}</button>
            </div>
          </div>
          <section className="qs-card">
            <h2 style={{ margin: 0, fontSize: 18 }}>{t.accountPresets}</h2>
            {account.active && (
              <form onSubmit={savePreset} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <input className="qs-search" placeholder={t.accountPresetLabel} required value={label} onChange={(e) => setLabel(e.target.value)} />
                <button type="submit" className="qs-btn-outline">{t.accountSavePreset}</button>
              </form>
            )}
            {presets.length === 0 ? <p className="qs-muted" style={{ margin: 0 }}>{t.accountNoPresets}</p> : (
              <ul className="qs-list">{presets.map((p) => <li key={p.id}><strong>{p.label}</strong> — <span className="qs-mono">{p.channels} ch · {p.seats} seats · {p.brands} brands</span> ({p.billing_cycle})</li>)}</ul>
            )}
            {msg && <p role="alert" style={{ color: "#9f1239", fontWeight: 600 }}>{msg}</p>}
          </section>
          <section className="qs-card">
            <h2 style={{ margin: 0, fontSize: 18 }}>{t.accountSubmissions}</h2>
            {subs.length === 0 ? <p className="qs-muted" style={{ margin: 0 }}>{t.accountNoSubs}</p> : (
              <ul className="qs-list">{subs.map((s) => <li key={s.id}><strong>{s.name}</strong> ({s.tier}) — {s.status}</li>)}</ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export function PolicyPage({ locale, kind }: { locale: SiteLocale; kind: "privacy" | "terms" | "refund" }) {
  const t = labels(locale);
  const title = kind === "privacy" ? t.privacyTitle : kind === "terms" ? t.termsTitle : t.refundTitle;
  const body =
    kind === "privacy"
      ? "QueueSnipe stores account sessions only when you choose to sign in with Google via Windseed. Anonymous product telemetry excludes personal emails, cross-site cookies, and full query strings."
      : kind === "terms"
        ? "All social media scheduler pricing estimates shown on QueueSnipe are for internal software budgeting only. They do not constitute legal advice or binding vendor quotes. Written vendor quotes always govern."
        : "One-time workbook purchases ($12 regular, $9 with WELCOME25) and vendor priority review fees ($29 regular, $20.30 with FOUNDER30) are processed by Dodo Payments and covered by a 14-day refund guarantee if the file is defective or review has not started.";
  return (
    <main className="qs-wrap" style={{ maxWidth: 760 }}>
      <Link to="/" className="qs-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 12px", fontSize: 34 }}>{title}</h1>
      <p>{body}</p>
      <p className="qs-disclaimer">{t.detailDisclaimer}</p>
    </main>
  );
}

export function CreditsPage({ locale, rows }: { locale: SiteLocale; rows: Array<{ slug: string; name: string; sourceUrl: string; hasLogo: boolean; previewSource: string }> }) {
  const t = labels(locale);
  return (
    <main className="qs-wrap">
      <Link to="/" className="qs-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: 34 }}>{t.creditsTitle}</h1>
      <p className="qs-muted">All logos and homepage preview images belong to their respective owners and are captured locally for identification.</p>
      <div className="qs-table-wrap qs-mt">
        <table>
          <thead><tr><th>{t.colTool}</th><th>{t.detailSource}</th><th>Preview</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.slug}><td>{r.name}</td><td><a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--terra)" }}>{r.sourceUrl}</a></td><td>{r.previewSource}</td></tr>)}</tbody>
        </table>
      </div>
    </main>
  );
}
