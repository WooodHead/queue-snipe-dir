import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  items,
  estimateSocialCost,
  basisLabelKey,
  formatUsd,
  getLogoPath,
  getPreviewPath,
  type BillingCycle,
  type SocialItem,
} from "../lib/catalog";
import type { SiteLocale } from "../lib/i18n-prefix-seo";
import { categoryLabel, labels } from "../lib/labels";
import { trackEvent } from "../lib/telemetry";
import type { CliffScenario, ComparisonPair } from "../data/collections";

function ToolLogo({ item, size = 36 }: { item: SocialItem; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="qs-monogram" style={{ width: size, height: size }} aria-hidden="true">
        {item.name.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img src={getLogoPath(item.slug)} alt="" width={size} height={size} loading="lazy" className="qs-logo" style={{ width: size, height: size }} onError={() => setFailed(true)} />
  );
}

export function Detail({ item, locale }: { item: SocialItem; locale: SiteLocale }) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  const [channels, setChannels] = useState(10);
  const [seats, setSeats] = useState(3);
  const [brands, setBrands] = useState(2);
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const est = estimateSocialCost(item, channels, seats, brands, cycle);
  const vp = item.verifiedPrice;

  const related = useMemo(() => items.filter((i) => i.slug !== item.slug && i.category === item.category).slice(0, 6), [item.slug, item.category]);

  return (
    <main className="qs-wrap qs-detail">
      <Link to="/" className="qs-back">← {t.back}</Link>
      <div className="qs-detail-head">
        <div className="qs-ident-lg">
          <ToolLogo item={item} size={56} />
          <div>
            <h1 style={{ margin: "0 0 6px" }}>{item.name}</h1>
            <p className="qs-muted" style={{ margin: 0 }}>{categoryLabel(item.category, locale)}</p>
          </div>
        </div>
        <div className="qs-hero-cta">
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="qs-btn-primary">{t.visit}</a>
          <Link to="/$" params={{ _splat: "submit" }} className="qs-btn-outline" onClick={() => trackEvent("claim_clicked", item.slug)}>{t.claimLink}</Link>
        </div>
      </div>

      <div className="qs-detail-grid">
        <div>
          <img src={getPreviewPath(item.slug)} alt={`${item.name} official website preview`} className="qs-preview" width={1280} height={800} />
          {vp && (
            <div className="qs-table-wrap">
              <h3>{isZh ? "不同团队规模年度预算参考" : "Annual cost across common team sizes"}</h3>
              <table>
                <thead>
                  <tr>
                    <th>{isZh ? "场景" : "Team profile"}</th>
                    <th className="qs-right">{t.colMonthly}</th>
                    <th className="qs-right">{t.colTotal}</th>
                  </tr>
                </thead>
                <tbody>
                  {([
                    ["Solo (3ch / 1u / 1b)", 3, 1, 1],
                    ["Small (6ch / 2u / 1b)", 6, 2, 1],
                    ["Team (12ch / 5u / 3b)", 12, 5, 3],
                    ["Agency (30ch / 8u / 6b)", 30, 8, 6],
                  ] as const).map(([lbl, c, u, b]) => {
                    const row = estimateSocialCost(item, c, u, b, cycle)!;
                    return (
                      <tr key={lbl}>
                        <td>{lbl}</td>
                        <td className="qs-right qs-mono">{formatUsd(row.monthlyUsd)}</td>
                        <td className="qs-right qs-mono" style={{ fontWeight: 700 }}>{formatUsd(row.annualTotalUsd)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="qs-card">
          <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{t.detailTitle}</h2>
          <p style={{ margin: "0 0 12px" }}>{item.summary}</p>
          <dl className="qs-dl">
            <div className="qs-dl-row"><dt>{t.detailCategory}</dt><dd>{categoryLabel(item.category, locale)}</dd></div>
            <div className="qs-dl-row"><dt>{t.detailChecked}</dt><dd className="qs-mono">{item.verifiedAt}</dd></div>
            <div className="qs-dl-row"><dt>{t.detailPlan}</dt><dd>{vp ? vp.planName : t.unreviewed}</dd></div>
            {vp && <div className="qs-dl-row"><dt>{t.colBasis}</dt><dd>{t[basisLabelKey(vp.basis)]}</dd></div>}
            <div className="qs-dl-row"><dt>{t.detailSource}</dt><dd><a href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--terra)" }}>{new URL(item.url).hostname.replace(/^www\./, "")}</a></dd></div>
            {vp && <div className="qs-dl-row"><dt>{t.detailPriceSource}</dt><dd><a href={vp.priceSourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--terra)" }} onClick={() => trackEvent("price_opened", item.slug)}>{isZh ? "官方价格页" : "Official pricing"}</a></dd></div>}
          </dl>

          {vp && est && (
            <div className="qs-mt" style={{ display: "grid", gap: 10 }}>
              <div className="qs-step-group" style={{ justifyContent: "space-between" }}>
                <span className="qs-step-lbl">{t.lblChannels}</span>
                <div className="qs-step-ctl">
                  <button type="button" onClick={() => setChannels(Math.max(1, channels - 2))}>−</button>
                  <span className="qs-step-val qs-mono">{channels}</span>
                  <button type="button" onClick={() => setChannels(Math.min(100, channels + 2))}>+</button>
                </div>
              </div>
              <div className="qs-step-group" style={{ justifyContent: "space-between" }}>
                <span className="qs-step-lbl">{t.lblSeats}</span>
                <div className="qs-step-ctl">
                  <button type="button" onClick={() => setSeats(Math.max(1, seats - 1))}>−</button>
                  <span className="qs-step-val qs-mono">{seats}</span>
                  <button type="button" onClick={() => setSeats(Math.min(50, seats + 1))}>+</button>
                </div>
              </div>
              <div className="qs-step-group" style={{ justifyContent: "space-between" }}>
                <span className="qs-step-lbl">{t.lblBrands}</span>
                <div className="qs-step-ctl">
                  <button type="button" onClick={() => setBrands(Math.max(1, brands - 1))}>−</button>
                  <span className="qs-step-val qs-mono">{brands}</span>
                  <button type="button" onClick={() => setBrands(Math.min(50, brands + 1))}>+</button>
                </div>
              </div>
              <div className="qs-seg" style={{ justifySelf: "start" }}>
                <button type="button" className={cycle === "annual" ? "is-on" : ""} onClick={() => setCycle("annual")}>{t.cycleAnnual}</button>
                <button type="button" className={cycle === "monthly" ? "is-on" : ""} onClick={() => setCycle("monthly")}>{t.cycleMonthly}</button>
              </div>
              <p className="qs-mono" style={{ fontSize: 30, fontWeight: 800, margin: "8px 0 0" }}>
                {formatUsd(est.annualTotalUsd)} <span className="qs-muted" style={{ fontFamily: "inherit", fontWeight: 500 }}>{t.perYear}</span>
              </p>
              <p className="qs-muted" style={{ margin: 0 }}>{est.breakdown}</p>
              <p className="qs-muted" style={{ margin: 0 }}>{vp.freeTierNote}</p>
              <p className="qs-muted" style={{ margin: 0 }}>{vp.scaleNote}</p>
            </div>
          )}
          <p className="qs-disclaimer">{t.detailDisclaimer}</p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="qs-section">
          <h2>{t.relatedTools}</h2>
          <div className="qs-grid">
            {related.map((r) => (
              <Link key={r.slug} to="/$" params={{ _splat: `tools/${r.slug}` }} className="qs-card" style={{ textDecoration: "none" }}>
                <div className="qs-ident">
                  <ToolLogo item={r} size={32} />
                  <div className="qs-name">
                    <span style={{ fontWeight: 700, fontSize: 16, color: "var(--forest)" }}>{r.name}</span>
                    <span>{r.verifiedPrice ? r.verifiedPrice.planName : t.unreviewed}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export function Compare({ locale, pairs, pairSlug }: { locale: SiteLocale; pairs: ComparisonPair[]; pairSlug: string }) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  const [channels, setChannels] = useState(12);
  const [seats, setSeats] = useState(4);
  const [brands, setBrands] = useState(3);
  const [cycle, setCycle] = useState<BillingCycle>("annual");

  const activePair = pairs.find((p) => p.slug === pairSlug) ?? null;
  const pickSlugs = useMemo(() => {
    if (activePair) return [activePair.a, activePair.b];
    if (typeof window !== "undefined") {
      const pick = new URLSearchParams(window.location.search).get("pick");
      if (pick) {
        const list = pick.split(",").filter((s) => items.some((i) => i.slug === s)).slice(0, 3);
        if (list.length >= 2) return list;
      }
    }
    return ["buffer", "hootsuite"];
  }, [activePair]);

  const compared = pickSlugs.map((s) => items.find((i) => i.slug === s)).filter((x): x is SocialItem => Boolean(x));

  return (
    <main className="qs-wrap">
      <Link to="/" className="qs-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{activePair ? activePair.title : t.comparePageTitle}</h1>
      <p className="qs-lead">{activePair ? activePair.angle : t.comparePageSub}</p>

      <section className="qs-ribbon qs-mt">
        <div className="qs-steppers">
          <div className="qs-step-group"><span className="qs-step-lbl">{t.lblChannels}</span><div className="qs-step-ctl"><button type="button" onClick={() => setChannels(Math.max(1, channels - 2))}>−</button><span className="qs-step-val qs-mono">{channels}</span><button type="button" onClick={() => setChannels(Math.min(100, channels + 2))}>+</button></div></div>
          <div className="qs-step-group"><span className="qs-step-lbl">{t.lblSeats}</span><div className="qs-step-ctl"><button type="button" onClick={() => setSeats(Math.max(1, seats - 1))}>−</button><span className="qs-step-val qs-mono">{seats}</span><button type="button" onClick={() => setSeats(Math.min(50, seats + 1))}>+</button></div></div>
          <div className="qs-step-group"><span className="qs-step-lbl">{t.lblBrands}</span><div className="qs-step-ctl"><button type="button" onClick={() => setBrands(Math.max(1, brands - 1))}>−</button><span className="qs-step-val qs-mono">{brands}</span><button type="button" onClick={() => setBrands(Math.min(50, brands + 1))}>+</button></div></div>
        </div>
        <div className="qs-seg">
          <button type="button" className={cycle === "annual" ? "is-on" : ""} onClick={() => setCycle("annual")}>{t.cycleAnnual}</button>
          <button type="button" className={cycle === "monthly" ? "is-on" : ""} onClick={() => setCycle("monthly")}>{t.cycleMonthly}</button>
        </div>
      </section>

      <div className="qs-table-wrap">
        <h3>{isZh ? "并排年费与计费单位差异" : "Side-by-side estimate"}</h3>
        <table>
          <thead>
            <tr>
              <th>{t.colTool}</th>
              <th>{t.colBasis}</th>
              <th>{t.detailPlan}</th>
              <th className="qs-right">{t.colMonthly}</th>
              <th className="qs-right">{t.colTotal}</th>
            </tr>
          </thead>
          <tbody>
            {compared.map((item) => {
              const est = estimateSocialCost(item, channels, seats, brands, cycle);
              return (
                <tr key={item.slug}>
                  <td><strong>{item.name}</strong></td>
                  <td>{est ? t[basisLabelKey(est.basis)] : "—"}</td>
                  <td>{item.verifiedPrice ? item.verifiedPrice.planName : t.unreviewed}</td>
                  <td className="qs-right qs-mono">{est ? formatUsd(est.monthlyUsd) : "—"}</td>
                  <td className="qs-right qs-mono" style={{ fontWeight: 700 }}>{est ? formatUsd(est.annualTotalUsd) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="qs-disclaimer">{t.detailDisclaimer}</p>

      <section className="qs-section">
        <h2>{t.compareFeatured}</h2>
        <div className="qs-grid">
          {pairs.map((p) => (
            <Link key={p.slug} to="/$" params={{ _splat: `compare/${p.slug}` }} className="qs-card" style={{ textDecoration: "none" }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>{p.title}</h3>
              <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>{p.angle}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

export function CliffIndex({ locale, scenarios, focusSlug }: { locale: SiteLocale; scenarios: CliffScenario[]; focusSlug: string }) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  const focus = scenarios.find((s) => s.slug === focusSlug) ?? null;

  return (
    <main className="qs-wrap">
      <Link to="/" className="qs-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{focus ? focus.title : t.cliffPageTitle}</h1>
      <p className="qs-lead">{focus ? focus.note : t.cliffPageSub}</p>

      {focus && (() => {
        const a = items.find((i) => i.slug === focus.toolA);
        const b = items.find((i) => i.slug === focus.toolB);
        if (!a || !b) return null;
        return (
          <div className="qs-table-wrap qs-mt">
            <h3>
              {focus.channelsFrom}→{focus.channelsTo} ch · {focus.seatsFrom}→{focus.seatsTo} seats · {focus.brandsFrom}→{focus.brandsTo} brands · {focus.billingCycle}
            </h3>
            <table>
              <thead>
                <tr>
                  <th>{t.colTool}</th>
                  <th className="qs-right">{isZh ? "变化前年费" : "Before / yr"}</th>
                  <th className="qs-right">{isZh ? "变化后年费" : "After / yr"}</th>
                  <th className="qs-right">{isZh ? "年度差额" : "Delta / yr"}</th>
                </tr>
              </thead>
              <tbody>
                {[a, b].map((tool) => {
                  const e1 = estimateSocialCost(tool, focus.channelsFrom, focus.seatsFrom, focus.brandsFrom, focus.billingCycle)?.annualTotalUsd ?? 0;
                  const e2 = estimateSocialCost(tool, focus.channelsTo, focus.seatsTo, focus.brandsTo, focus.billingCycle)?.annualTotalUsd ?? 0;
                  return (
                    <tr key={tool.slug}>
                      <td><strong>{tool.name}</strong></td>
                      <td className="qs-right qs-mono">{formatUsd(e1)}</td>
                      <td className="qs-right qs-mono">{formatUsd(e2)}</td>
                      <td className="qs-right qs-mono" style={{ fontWeight: 700 }}>{e2 >= e1 ? "+" : ""}{formatUsd(e2 - e1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })()}

      <section className="qs-section">
        <div className="qs-grid">
          {scenarios.map((s) => {
            const a = items.find((i) => i.slug === s.toolA);
            const b = items.find((i) => i.slug === s.toolB);
            const ea = a ? estimateSocialCost(a, s.channelsTo, s.seatsTo, s.brandsTo, s.billingCycle) : null;
            const eb = b ? estimateSocialCost(b, s.channelsTo, s.seatsTo, s.brandsTo, s.billingCycle) : null;
            return (
              <Link key={s.slug} to="/$" params={{ _splat: `budget/${s.slug}` }} className="qs-card" style={{ textDecoration: "none" }}>
                <h3 style={{ margin: 0, fontSize: 17 }}>{s.title}</h3>
                <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>{s.note}</p>
                {ea && eb && (
                  <p className="qs-mono" style={{ margin: "auto 0 0", fontSize: 12, color: "var(--forest)" }}>
                    {a?.name}: {formatUsd(ea.annualTotalUsd)}/yr · {b?.name}: {formatUsd(eb.annualTotalUsd)}/yr
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      </section>
      <p className="qs-disclaimer">{t.detailDisclaimer}</p>
    </main>
  );
}
