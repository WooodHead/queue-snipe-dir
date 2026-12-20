import rawCatalog from "../data/catalog.json";

export type PricingBasis = "channel" | "seat" | "brand-tier" | "free-oss";
export type BillingCycle = "annual" | "monthly";

export interface VerifiedPrice {
  basis: PricingBasis;
  planName: string;
  annualMonthlyUsd: number;
  monthlyUsd: number;
  includedChannels: number;
  includedSeats: number;
  includedBrands: number;
  extraChannelUsd: number;
  extraSeatUsd: number;
  freeTierNote: string;
  scaleNote: string;
  exactScaling: boolean;
  priceSourceUrl: string;
}

export interface SocialItem {
  slug: string;
  name: string;
  category: string;
  url: string;
  pricingUrl: string;
  summary: string;
  isOss: boolean;
  verifiedAt: string;
  verifiedPrice: VerifiedPrice | null;
}

export const items = rawCatalog as SocialItem[];
export const pricedItems = items.filter((i) => i.verifiedPrice !== null);

export function getLogoPath(slug: string): string {
  return `/media/items/logos/${slug}.png`;
}

export function getPreviewPath(slug: string): string {
  return `/media/items/previews/${slug}.jpg`;
}

export interface SocialCostEstimate {
  monthlyUsd: number;
  annualTotalUsd: number;
  basis: PricingBasis;
  exactScaling: boolean;
  breakdown: string;
}

export function estimateSocialCost(
  item: SocialItem,
  channels: number,
  seats: number,
  brands: number,
  cycle: BillingCycle,
): SocialCostEstimate | null {
  const vp = item.verifiedPrice;
  if (!vp) return null;

  const ch = Math.max(1, Math.min(200, Math.round(channels)));
  const st = Math.max(1, Math.min(100, Math.round(seats)));
  const br = Math.max(1, Math.min(100, Math.round(brands)));
  const base = cycle === "annual" ? vp.annualMonthlyUsd : vp.monthlyUsd;

  if (vp.basis === "free-oss") {
    return {
      monthlyUsd: 0,
      annualTotalUsd: 0,
      basis: vp.basis,
      exactScaling: true,
      breakdown: "$0 self-hosted license (hosting billed separately)",
    };
  }

  if (vp.basis === "channel") {
    // Publer gives every 10th social account free (pay for 9 per 10).
    const billableCh = item.slug === "publer" ? ch - Math.floor(ch / 10) : ch;
    const seatExtra = Math.max(0, st - (vp.includedSeats || 0)) * vp.extraSeatUsd;
    const m = round2(billableCh * base + seatExtra);
    return {
      monthlyUsd: m,
      annualTotalUsd: round2(m * 12),
      basis: vp.basis,
      exactScaling: vp.exactScaling,
      breakdown: `${billableCh} billed ch × ${formatUsd(base)}/mo${seatExtra > 0 ? ` + ${formatUsd(seatExtra)} seats` : ""}`,
    };
  }

  if (vp.basis === "seat") {
    const m = round2(st * base);
    return {
      monthlyUsd: m,
      annualTotalUsd: round2(m * 12),
      basis: vp.basis,
      exactScaling: vp.exactScaling,
      breakdown: `${st} seat${st > 1 ? "s" : ""} × ${formatUsd(base)}/mo`,
    };
  }

  // Exact published workspace/brand rules
  if (item.slug === "planable") {
    const m = round2(br * base);
    return {
      monthlyUsd: m,
      annualTotalUsd: round2(m * 12),
      basis: vp.basis,
      exactScaling: true,
      breakdown: `${br} workspace${br > 1 ? "s" : ""} × ${formatUsd(base)}/mo (unlimited users)`,
    };
  }
  if (item.slug === "cloud-campaign") {
    const extraBr = Math.max(0, br - 5);
    const m = round2(base + extraBr * 29);
    return {
      monthlyUsd: m,
      annualTotalUsd: round2(m * 12),
      basis: vp.basis,
      exactScaling: true,
      breakdown: `${formatUsd(base)} (5 brands)${extraBr > 0 ? ` + ${extraBr} × $29/mo` : ""}`,
    };
  }
  if (item.slug === "coschedule") {
    const extraCh = Math.max(0, ch - vp.includedChannels);
    const extraSt = Math.max(0, st - vp.includedSeats);
    const m = round2(base + extraCh * vp.extraChannelUsd + extraSt * vp.extraSeatUsd);
    return {
      monthlyUsd: m,
      annualTotalUsd: round2(m * 12),
      basis: vp.basis,
      exactScaling: true,
      breakdown: `${formatUsd(base)} base${extraSt > 0 ? ` + ${extraSt} seat × $29` : ""}${extraCh > 0 ? ` + ${extraCh} ch × $5` : ""}`,
    };
  }
  if (item.slug === "pallyy") {
    const extraBr = Math.max(0, br - vp.includedBrands);
    const extraSt = Math.max(0, st - vp.includedSeats);
    const m = round2(base + extraBr * 10 + extraSt * 10);
    return {
      monthlyUsd: m,
      annualTotalUsd: round2(m * 12),
      basis: vp.basis,
      exactScaling: true,
      breakdown: `${formatUsd(base)} base${extraBr > 0 ? ` + ${extraBr} set × $10` : ""}${extraSt > 0 ? ` + ${extraSt} user × $10` : ""}`,
    };
  }

  // Bundled brand/channel/seat tier scaling estimate
  const multCh = vp.includedChannels > 0 ? Math.ceil(ch / vp.includedChannels) : 1;
  const multSt = vp.includedSeats > 0 ? Math.ceil(st / vp.includedSeats) : 1;
  const multBr = vp.includedBrands > 0 ? Math.ceil(br / vp.includedBrands) : 1;
  const tiers = Math.max(1, multCh, multSt, multBr);
  const m = round2(base * tiers);
  return {
    monthlyUsd: m,
    annualTotalUsd: round2(m * 12),
    basis: vp.basis,
    exactScaling: false,
    breakdown: tiers === 1 ? `1× ${vp.planName}` : `Est. ${tiers}× bundled tier (confirm quote)`,
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatUsd(n: number): string {
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function basisLabelKey(basis: PricingBasis): "basisLabelChannel" | "basisLabelSeat" | "basisLabelBrand" | "basisLabelOss" {
  switch (basis) {
    case "channel": return "basisLabelChannel";
    case "seat": return "basisLabelSeat";
    case "brand-tier": return "basisLabelBrand";
    case "free-oss": return "basisLabelOss";
  }
}
