import { items, pricedItems, estimateSocialCost, type BillingCycle } from "./catalog";
import { buildXlsxBytes, type Cell, type Sheet } from "./xlsx";

export interface SocialWorkbookOptions {
  sampleOnly: boolean;
  channels: number;
  seats: number;
  brands: number;
  billingCycle: BillingCycle;
}

const SAMPLE_SLUGS = [
  "buffer",
  "hootsuite",
  "sprout-social",
  "metricool",
  "agorapulse",
  "sendible",
  "planable",
  "cloud-campaign",
  "coschedule",
  "postiz",
];

function hdr(values: string[]): Cell[] {
  return values.map((v) => ({ v, s: 1 }));
}

export function buildSocialWorkbook(opts: SocialWorkbookOptions): Uint8Array {
  const ch = Math.min(200, Math.max(1, Math.round(Number.isFinite(opts.channels) ? opts.channels : 10)));
  const st = Math.min(100, Math.max(1, Math.round(Number.isFinite(opts.seats) ? opts.seats : 3)));
  const br = Math.min(100, Math.max(1, Math.round(Number.isFinite(opts.brands) ? opts.brands : 2)));
  const cycle: BillingCycle = opts.billingCycle === "monthly" ? "monthly" : "annual";

  const selected = opts.sampleOnly
    ? SAMPLE_SLUGS.map((slug) => pricedItems.find((i) => i.slug === slug)).filter((x): x is (typeof pricedItems)[number] => Boolean(x))
    : pricedItems;

  const inputsSheet: Sheet = {
    name: "Inputs",
    widths: [34, 22, 46],
    rows: [
      hdr(["Parameter", "Value", "Notes"]),
      [{ v: "Workbook Scope" }, { v: opts.sampleOnly ? "Sample (10 tools)" : `Full (${pricedItems.length} verified models)` }, { v: "QueueSnipe verified 2026-12-20" }],
      [{ v: "Budget Date" }, { v: "2026-12-20" }, { v: "Internal software budgeting only" }],
      [{ v: "Social Channels" }, { v: ch, s: 4 }, { v: "Edit this cell to recalculate sheets" }],
      [{ v: "Team Seats" }, { v: st, s: 4 }, { v: "Internal users + reviewers needing login" }],
      [{ v: "Client Brands / Workspaces" }, { v: br, s: 4 }, { v: "Separate client brands or locations" }],
      [{ v: "Billing Cycle" }, { v: cycle }, { v: "annual or monthly" }],
      [{ v: "Important Notice" }, { v: "Estimates only" }, { v: "Excludes taxes, ad spend, SMS/listening add-ons, and hosting labor. Written vendor quotes govern." }],
    ],
  };

  const rateRows: Cell[][] = [
    hdr(["Platform", "Category", "Billing Unit", "Scaling Mode", "Base Rate ($)", "Monthly Est. ($)", "Annual Est. ($)", "Published Source"]),
  ];

  selected.forEach((item, idx) => {
    const vp = item.verifiedPrice!;
    const est = estimateSocialCost(item, ch, st, br, cycle)!;
    const r = idx + 2;
    const baseRate = cycle === "annual" ? vp.annualMonthlyUsd : vp.monthlyUsd;

    let monthlyFormula = `${baseRate}`;
    if (vp.basis === "free-oss") {
      monthlyFormula = "0";
    } else if (vp.basis === "channel") {
      const seatAdd = vp.extraSeatUsd > 0 ? `+MAX(0,Inputs!$B$5-${vp.includedSeats})*${vp.extraSeatUsd}` : "";
      monthlyFormula = item.slug === "publer"
        ? `ROUND((Inputs!$B$4-INT(Inputs!$B$4/10))*E${r}${seatAdd},2)`
        : `ROUND(Inputs!$B$4*E${r}${seatAdd},2)`;
    } else if (vp.basis === "seat") {
      monthlyFormula = `ROUND(Inputs!$B$5*E${r},2)`;
    } else if (item.slug === "planable") {
      monthlyFormula = `ROUND(Inputs!$B$6*E${r},2)`;
    } else if (item.slug === "cloud-campaign") {
      monthlyFormula = `ROUND(E${r}+MAX(0,Inputs!$B$6-5)*29,2)`;
    } else if (item.slug === "coschedule") {
      monthlyFormula = `ROUND(E${r}+MAX(0,Inputs!$B$4-${vp.includedChannels})*5+MAX(0,Inputs!$B$5-${vp.includedSeats})*29,2)`;
    } else if (item.slug === "pallyy") {
      monthlyFormula = `ROUND(E${r}+MAX(0,Inputs!$B$6-${vp.includedBrands})*10+MAX(0,Inputs!$B$5-${vp.includedSeats})*10,2)`;
    } else {
      const parts = [
        "1",
        vp.includedChannels > 0 ? `ROUNDUP(Inputs!$B$4/${vp.includedChannels},0)` : "1",
        vp.includedSeats > 0 ? `ROUNDUP(Inputs!$B$5/${vp.includedSeats},0)` : "1",
        vp.includedBrands > 0 ? `ROUNDUP(Inputs!$B$6/${vp.includedBrands},0)` : "1",
      ];
      monthlyFormula = `ROUND(E${r}*MAX(${parts.join(",")}),2)`;
    }

    rateRows.push([
      { v: item.name },
      { v: item.category },
      { v: vp.basis },
      { v: vp.exactScaling ? "Exact formula" : "Est. tier bundle" },
      { v: baseRate, s: 2 },
      { f: monthlyFormula, v: est.monthlyUsd, s: 2 },
      { f: `ROUND(F${r}*12,2)`, v: est.annualTotalUsd, s: 3 },
      { v: vp.priceSourceUrl },
    ]);
  });

  const rateSheet: Sheet = {
    name: "Rate Comparison",
    widths: [20, 24, 14, 16, 15, 16, 16, 38],
    rows: rateRows,
  };

  const configs: Array<[string, number, number, number]> = [
    ["Solo (3ch/1u/1b)", 3, 1, 1],
    ["Small (6ch/2u/1b)", 6, 2, 1],
    ["Team (12ch/5u/3b)", 12, 5, 3],
    ["Agency (30ch/8u/6b)", 30, 8, 6],
    ["Large (60ch/12u/15b)", 60, 12, 15],
  ];
  const cliffRows: Cell[][] = [
    hdr(["Platform", "Unit", ...configs.map(([lbl]) => `${lbl} / yr`)]),
    ...selected.map((item) => [
      { v: item.name },
      { v: item.verifiedPrice!.basis },
      ...configs.map(([, c, u, b]) => ({
        v: estimateSocialCost(item, c, u, b, cycle)!.annualTotalUsd,
        s: 2,
      })),
    ]),
  ];
  const cliffSheet: Sheet = {
    name: "Agency Scaling Matrix",
    widths: [20, 14, ...configs.map(() => 20)],
    rows: cliffRows,
  };

  const dirList = opts.sampleOnly ? items.slice(0, 25) : items;
  const dirSheet: Sheet = {
    name: "Full Directory",
    widths: [22, 24, 18, 12, 34, 38],
    rows: [
      hdr(["Platform", "Category", "Pricing Status", "Open Source", "Website", "Pricing URL"]),
      ...dirList.map((i) => [
        { v: i.name },
        { v: i.category },
        { v: i.verifiedPrice ? (i.verifiedPrice.exactScaling ? "Exact published" : "Verified entry") : "Quote required" },
        { v: i.isOss ? "Yes" : "No" },
        { v: i.url },
        { v: i.pricingUrl },
      ]),
    ],
  };

  const rfpSheet: Sheet = {
    name: "Approval & API Scorecard",
    widths: [30, 16, 14, 14, 14, 38],
    rows: [
      hdr(["Evaluation Criterion", "Weight (%)", "Vendor A (1-5)", "Vendor B (1-5)", "Vendor C (1-5)", "Procurement Check"]),
      [{ v: "External client approvals" }, { v: 20 }, { v: 4 }, { v: 4 }, { v: 4 }, { v: "No login fee for client approvers" }],
      [{ v: "3-year seat growth cost" }, { v: 20 }, { v: 3 }, { v: 4 }, { v: 4 }, { v: "Test adding 5 seats before annual lock" }],
      [{ v: "Unified inbox & SLA tags" }, { v: 15 }, { v: 4 }, { v: 4 }, { v: 3 }, { v: "Comments, DMs, mentions in one queue" }],
      [{ v: "Video / Reels / TikTok native" }, { v: 15 }, { v: 4 }, { v: 4 }, { v: 4 }, { v: "Direct publish vs push notification" }],
      [{ v: "White-label reporting" }, { v: 10 }, { v: 3 }, { v: 4 }, { v: 4 }, { v: "Custom domain & scheduled PDFs" }],
      [{ v: "Bulk CSV & API webhooks" }, { v: 10 }, { v: 4 }, { v: 4 }, { v: 5 }, { v: "Export post history cleanly at exit" }],
      [{ v: "Security & SSO / roles" }, { v: 10 }, { v: 3 }, { v: 4 }, { v: 4 }, { v: "Draft vs publish role permissions" }],
      [
        { v: "Weighted Score (/5.0)", s: 4 },
        { f: "SUM(B2:B8)", v: 100, s: 4 },
        { f: "ROUND(SUMPRODUCT(B2:B8,C2:C8)/100,2)", v: 3.6, s: 4 },
        { f: "ROUND(SUMPRODUCT(B2:B8,D2:D8)/100,2)", v: 4.0, s: 4 },
        { f: "ROUND(SUMPRODUCT(B2:B8,E2:E8)/100,2)", v: 4.0, s: 4 },
        { v: "Higher score indicates stronger agency fit" },
      ],
    ],
  };

  return buildXlsxBytes([inputsSheet, rateSheet, cliffSheet, dirSheet, rfpSheet]);
}
