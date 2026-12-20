import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  items,
  pricedItems,
  estimateSocialCost,
  basisLabelKey,
  formatUsd,
  getLogoPath,
  type BillingCycle,
  type SocialItem,
} from "../lib/catalog";
import { localizePath, type SiteLocale } from "../lib/i18n-prefix-seo";
import { categoryLabel, labels } from "../lib/labels";
import { trackEvent } from "../lib/telemetry";

interface DiscoveredRepo {
  slug: string;
  name: string;
  website: string;
  topic: string;
  stars: number;
  sourceUpdatedAt?: string;
}

const CATEGORIES = [
  "Multi-channel suite",
  "Agency inbox & approval",
  "Enterprise suite",
  "Brand matrix",
  "Per-channel scheduler",
  "Visual planner",
  "Evergreen & RSS queue",
  "Listening & analytics",
  "Creator & thread studio",
  "AI social studio",
  "Content calendar",
  "Scheduling API",
  "Open source",
] as const;

type BasisFilter = "all" | "channel" | "seat" | "brand-tier" | "free-oss";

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
    <img
      src={getLogoPath(item.slug)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className="qs-logo"
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  testId,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  testId: string;
}) {
  return (
    <div className="qs-step-group">
      <span className="qs-step-lbl">{label}</span>
      <div className="qs-step-ctl">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - (value > 15 ? 5 : 1)))}
        >
          −
        </button>
        <span className="qs-step-val qs-mono" data-testid={testId}>{value}</span>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + (value >= 15 ? 5 : 1)))}
        >
          +
        </button>
      </div>
    </div>
  );
}

export function Directory({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  const [channels, setChannels] = useState(10);
  const [seats, setSeats] = useState(3);
  const [brands, setBrands] = useState(2);
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [basisFilter, setBasisFilter] = useState<BasisFilter>("all");
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [onlyOss, setOnlyOss] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [discovered, setDiscovered] = useState<DiscoveredRepo[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/discovery/items")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        const rows = (d as { items?: DiscoveredRepo[] } | null)?.items;
        if (!cancelled && Array.isArray(rows)) setDiscovered(rows.slice(0, 6));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (onlyPriced && !item.verifiedPrice) return false;
      if (onlyOss && !item.isOss) return false;
      if (basisFilter !== "all" && item.verifiedPrice?.basis !== basisFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.category} ${item.summary} ${item.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, onlyPriced, onlyOss, basisFilter, query]);

  const toggleSelect = (slug: string) => {
    setSelected((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      trackEvent("compare_added", slug);
      return [...prev, slug];
    });
  };

  const sampleHref = `/api/export/sample?ch=${channels}&seats=${seats}&brands=${brands}&cycle=${cycle}`;
  const compareBase = localizePath("/compare", locale);
  const compareHref = selected.length >= 2 ? `${compareBase}?pick=${selected.join(",")}` : compareBase;

  return (
    <main className="qs-wrap">
      <section className="qs-hero">
        <div>
          <h1>{t.heroTitle}</h1>
          <p className="qs-lead">{t.heroLead}</p>
        </div>
        <div className="qs-hero-cta">
          <a href={sampleHref} className="qs-btn-outline" onClick={() => trackEvent("sample_download", `${channels}-${seats}-${brands}`)}>
            {t.ctaSample}
          </a>
          <Link to="/$" params={{ _splat: "pricing" }} className="qs-btn-primary">
            {t.ctaPro}
          </Link>
        </div>
      </section>

      <section className="qs-ribbon" aria-label={t.lblChannels}>
        <div className="qs-steppers">
          <Stepper label={t.lblChannels} value={channels} min={1} max={100} onChange={(v) => { setChannels(v); trackEvent("budget_changed", `ch-${v}`); }} testId="val-channels" />
          <Stepper label={t.lblSeats} value={seats} min={1} max={50} onChange={(v) => { setSeats(v); trackEvent("budget_changed", `seat-${v}`); }} testId="val-seats" />
          <Stepper label={t.lblBrands} value={brands} min={1} max={50} onChange={(v) => { setBrands(v); trackEvent("budget_changed", `brand-${v}`); }} testId="val-brands" />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div className="qs-seg" role="group" aria-label={t.lblCycle}>
            <button type="button" className={cycle === "annual" ? "is-on" : ""} aria-pressed={cycle === "annual"} onClick={() => setCycle("annual")}>{t.cycleAnnual}</button>
            <button type="button" className={cycle === "monthly" ? "is-on" : ""} aria-pressed={cycle === "monthly"} onClick={() => setCycle("monthly")}>{t.cycleMonthly}</button>
          </div>
          <div className="qs-seg" role="group" aria-label="View mode">
            <button type="button" className={view === "cards" ? "is-on" : ""} aria-pressed={view === "cards"} onClick={() => setView("cards")}>{t.viewCards}</button>
            <button type="button" className={view === "table" ? "is-on" : ""} aria-pressed={view === "table"} onClick={() => setView("table")}>{t.viewTable}</button>
          </div>
        </div>
      </section>

      <section className="qs-toolbar">
        <div className="qs-toolbar-top">
          <input
            type="search"
            className="qs-search"
            placeholder={t.searchPlaceholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.length >= 2) trackEvent("search_used", "directory");
            }}
          />
          <div className="qs-toggles">
            <label><input type="checkbox" checked={onlyPriced} onChange={(e) => setOnlyPriced(e.target.checked)} /><span>{t.onlyPriced} ({pricedItems.length})</span></label>
            <label><input type="checkbox" checked={onlyOss} onChange={(e) => setOnlyOss(e.target.checked)} /><span>{t.onlyOss}</span></label>
            <span className="qs-muted">{filtered.length} / {items.length}</span>
          </div>
        </div>
        <div className="qs-pills" role="group" aria-label={t.colBasis}>
          {(
            [
              ["all", t.basisAll],
              ["channel", t.basisChannel],
              ["seat", t.basisSeat],
              ["brand-tier", t.basisBrand],
              ["free-oss", t.basisOss],
            ] as const
          ).map(([k, lbl]) => (
            <button key={k} type="button" className={`qs-pill ${basisFilter === k ? "is-on" : ""}`} onClick={() => setBasisFilter(k)}>
              {lbl}
            </button>
          ))}
        </div>
        <div className="qs-pills" role="group" aria-label={t.detailCategory}>
          <button type="button" className={`qs-pill ${category === "all" ? "is-on" : ""}`} onClick={() => setCategory("all")}>
            {t.allCategories} ({items.length})
          </button>
          {CATEGORIES.map((cat) => {
            const count = items.filter((i) => i.category === cat).length;
            if (count === 0) return null;
            return (
              <button key={cat} type="button" className={`qs-pill ${category === cat ? "is-on" : ""}`} onClick={() => setCategory(cat)}>
                {categoryLabel(cat, locale)} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {view === "cards" ? (
        <section className="qs-grid" aria-label={t.brand}>
          {filtered.map((item) => {
            const est = estimateSocialCost(item, channels, seats, brands, cycle);
            const isSel = selected.includes(item.slug);
            return (
              <article className="qs-card" key={item.slug}>
                <div className="qs-card-head">
                  <div className="qs-ident">
                    <ToolLogo item={item} size={36} />
                    <div className="qs-name">
                      <Link to="/$" params={{ _splat: `tools/${item.slug}` }} onClick={() => trackEvent("tool_opened", item.slug)}>
                        {item.name}
                      </Link>
                      <span>{categoryLabel(item.category, locale)}</span>
                    </div>
                  </div>
                  <span className={`qs-unit ${est ? "" : "qs-unit-muted"}`}>
                    {est ? t[basisLabelKey(est.basis)] : t.unreviewed}
                  </span>
                </div>
                <div className="qs-price-block">
                  {est ? (
                    <>
                      <div className="qs-price-big qs-mono">
                        {est.basis === "free-oss" ? "$0" : formatUsd(est.annualTotalUsd)}
                        <span className="qs-muted" style={{ marginLeft: 6, fontWeight: 500, fontFamily: "inherit" }}>
                          {est.basis === "free-oss" ? t.freeOss : t.perYear}
                        </span>
                      </div>
                      <div className="qs-price-sub">{est.breakdown}</div>
                    </>
                  ) : (
                    <>
                      <div className="qs-price-big" style={{ fontSize: 22, color: "var(--muted)" }}>{t.unreviewed}</div>
                      <div className="qs-price-sub">{item.summary.slice(0, 72)}</div>
                    </>
                  )}
                </div>
                <div className="qs-card-foot">
                  <Link to="/$" params={{ _splat: `tools/${item.slug}` }} className="qs-muted" style={{ fontWeight: 600, color: "var(--terra)" }}>
                    {isZh ? "查看明细" : "Details"} →
                  </Link>
                  <button type="button" className={`qs-chk-btn ${isSel ? "is-on" : ""}`} aria-pressed={isSel} onClick={() => toggleSelect(item.slug)}>
                    {isSel ? "✓ " : "+ "}{t.compare}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="qs-table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.colTool}</th>
                <th>{t.colBasis}</th>
                <th className="qs-right">{t.colMonthly}</th>
                <th className="qs-right">{t.colTotal}</th>
                <th>{t.colCompare}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const est = estimateSocialCost(item, channels, seats, brands, cycle);
                const isSel = selected.includes(item.slug);
                return (
                  <tr key={item.slug}>
                    <td>
                      <div className="qs-ident">
                        <ToolLogo item={item} size={28} />
                        <Link to="/$" params={{ _splat: `tools/${item.slug}` }} style={{ fontWeight: 700 }}>{item.name}</Link>
                      </div>
                    </td>
                    <td>{est ? t[basisLabelKey(est.basis)] : t.unreviewed}</td>
                    <td className="qs-right qs-mono">{est ? formatUsd(est.monthlyUsd) : "—"}</td>
                    <td className="qs-right qs-mono" style={{ fontWeight: 700 }}>{est ? (est.basis === "free-oss" ? t.freeOss : formatUsd(est.annualTotalUsd)) : t.unreviewed}</td>
                    <td>
                      <button type="button" className={`qs-chk-btn ${isSel ? "is-on" : ""}`} onClick={() => toggleSelect(item.slug)}>
                        {isSel ? "✓" : "+"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="qs-disclaimer">{t.detailDisclaimer}</p>

      {discovered.length > 0 && (
        <section className="qs-section">
          <h2>{t.ossSectionTitle}</h2>
          <p className="qs-muted" style={{ margin: "0 0 16px" }}>{t.ossSectionSub}</p>
          <div className="qs-grid">
            {discovered.map((repo) => (
              <a key={repo.slug} href={repo.website} target="_blank" rel="noopener noreferrer" className="qs-card">
                <h3 style={{ margin: 0, fontSize: 17 }}>{repo.name}</h3>
                <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>{repo.topic}</p>
                <p className="qs-mono" style={{ margin: "auto 0 0", fontSize: 12 }}>
                  ★ {repo.stars.toLocaleString("en-US")}{repo.sourceUpdatedAt ? ` · ${repo.sourceUpdatedAt}` : ""}
                </p>
              </a>
            ))}
          </div>
        </section>
      )}

      {selected.length > 0 && (
        <div className="qs-compare-bar" role="status" aria-live="polite">
          <span>{selected.length}/3 {t.shortlist}: {selected.map((s) => items.find((i) => i.slug === s)?.name ?? s).join(", ")}</span>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button type="button" onClick={() => setSelected([])}>{t.clear}</button>
            <button
              type="button"
              className="qs-compare-go"
              onClick={() => {
                trackEvent("compare_opened", selected.join(","));
                window.location.href = compareHref;
              }}
            >
              {t.compare} ({selected.length})
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
