import { items, type BillingCycle } from "../lib/catalog";

export interface ComparisonPair {
  slug: string;
  a: string;
  b: string;
  title: string;
  angle: string;
}

export interface CliffScenario {
  slug: string;
  title: string;
  channelsFrom: number;
  channelsTo: number;
  seatsFrom: number;
  seatsTo: number;
  brandsFrom: number;
  brandsTo: number;
  billingCycle: BillingCycle;
  toolA: string;
  toolB: string;
  note: string;
}

export interface GuideMeta {
  slug: string;
  title: string;
  titleZh: string;
  summary: string;
  summaryZh: string;
  readMinutes: number;
  updatedAt: string;
}

const rawPairs: Array<[string, string, string]> = [
  ["buffer", "hootsuite", "Per-channel unlimited seats vs per-user enterprise pricing"],
  ["buffer", "sprout-social", "Lean channel billing vs $199/seat suites"],
  ["buffer", "publer", "Two per-channel schedulers with free tiers"],
  ["buffer", "metricool", "Per-channel stacking vs flat brand tiers"],
  ["buffer", "hypefury", "Multi-network team queue vs creator platform pricing"],
  ["hootsuite", "sprout-social", "High-seat social enterprise suites head to head"],
  ["hootsuite", "agorapulse", "Inbox-centric per-user pricing compared"],
  ["hootsuite", "sendible", "Per-user markups vs unlimited-user agency tiers"],
  ["sprout-social", "sendible", "Seat cost explosion vs workspace bundles"],
  ["sprout-social", "cloud-campaign", "Enterprise seat model vs agency brand workspaces"],
  ["metricool", "socialpilot", "Flat brand bundles vs SMB agency tiers"],
  ["metricool", "later", "Analytics-first brand tiers vs visual social sets"],
  ["planable", "sendible", "Unlimited-user approval workspaces compared"],
  ["planable", "loomly", "Per-workspace approvals vs bundled account limits"],
  ["cloud-campaign", "planable", "Agency brand scaling from 5 to 20 clients"],
  ["socialpilot", "vista-social", "Agency accounts & seat limits compared"],
  ["contentstudio", "socialbee", "Multi-brand AI suites vs evergreen queues"],
  ["coschedule", "buffer", "Base bundle + add-ons vs pure per-channel"],
  ["pallyy", "later", "Visual planners with social-set pricing"],
  ["zoho-social", "social-champ", "Budget brand plans for small teams"],
  ["napoleoncat", "agorapulse", "Social inbox moderation tiers side by side"],
  ["statusbrew", "sprout-social", "Approval workflows without $199/seat pricing"],
  ["later", "planoly", "Instagram & TikTok visual set bundles"],
  ["postiz", "buffer", "Self-hosted $0 license vs managed per-channel"],
  ["mixpost", "sendible", "Self-hosted Lite OSS vs agency cloud bundles"],
  ["socioboard", "hootsuite", "Open-source self-hosting vs enterprise seat billing"],
  ["postiz", "mixpost", "Two modern self-hosted social schedulers"],
  ["social-champ", "publer", "Low-cost agency account scaling compared"],
];

export const comparisonPairs: ComparisonPair[] = rawPairs
  .filter(([a, b]) => items.some((i) => i.slug === a) && items.some((i) => i.slug === b))
  .map(([a, b, angle]) => {
    const na = items.find((i) => i.slug === a)!.name;
    const nb = items.find((i) => i.slug === b)!.name;
    return { slug: `${a}-vs-${b}`, a, b, title: `${na} vs ${nb}`, angle };
  });

const rawScenarios: CliffScenario[] = [
  { slug: "sprout-5-seats-vs-buffer-15-ch", title: "5 seats & 15 channels: seat fees vs channel fees", channelsFrom: 15, channelsTo: 15, seatsFrom: 2, seatsTo: 5, brandsFrom: 3, brandsTo: 3, billingCycle: "annual", toolA: "sprout-social", toolB: "buffer", note: "Adding 3 reviewers triples seat-based spend while Buffer stays flat." },
  { slug: "hootsuite-2-to-6-users", title: "Adding 4 collaborators on Hootsuite Standard", channelsFrom: 10, channelsTo: 10, seatsFrom: 2, seatsTo: 6, brandsFrom: 2, brandsTo: 2, billingCycle: "annual", toolA: "hootsuite", toolB: "sendible", note: "Unlimited-user agency plans absorb extra reviewers at $0 extra." },
  { slug: "agorapulse-3-to-8-seats", title: "Support team growing from 3 to 8 inbox agents", channelsFrom: 10, channelsTo: 10, seatsFrom: 3, seatsTo: 8, brandsFrom: 2, brandsTo: 2, billingCycle: "annual", toolA: "agorapulse", toolB: "planable", note: "Per-seat inbox vs per-workspace unlimited users." },
  { slug: "buffer-5-to-30-channels", title: "Agency scaling from 5 to 30 client channels", channelsFrom: 5, channelsTo: 30, seatsFrom: 4, seatsTo: 4, brandsFrom: 5, brandsTo: 5, billingCycle: "annual", toolA: "buffer", toolB: "cloud-campaign", note: "Where flat 5-brand unlimited-channel pricing beats per-channel." },
  { slug: "publer-9-to-10-free-slot", title: "Publer's 10th-channel-free rule vs Buffer", channelsFrom: 9, channelsTo: 12, seatsFrom: 2, seatsTo: 2, brandsFrom: 2, brandsTo: 2, billingCycle: "annual", toolA: "publer", toolB: "buffer", note: "10th account discount across multi-account teams." },
  { slug: "cloud-campaign-5-to-15-brands", title: "Growing agency: 5 to 15 client brands", channelsFrom: 30, channelsTo: 75, seatsFrom: 6, seatsTo: 6, brandsFrom: 5, brandsTo: 15, billingCycle: "annual", toolA: "cloud-campaign", toolB: "planable", note: "Exact +$29/brand vs +$49/workspace with unlimited users." },
  { slug: "coschedule-add-seats-and-profiles", title: "CoSchedule add-on creep from 2 to 6 seats", channelsFrom: 5, channelsTo: 12, seatsFrom: 2, seatsTo: 6, brandsFrom: 2, brandsTo: 2, billingCycle: "annual", toolA: "coschedule", toolB: "socialpilot", note: "Exact +$29/seat and +$5/profile add-on math." },
  { slug: "pallyy-10-to-20-sets", title: "Visual agency expanding 10 to 20 social sets", channelsFrom: 30, channelsTo: 60, seatsFrom: 3, seatsTo: 6, brandsFrom: 10, brandsTo: 20, billingCycle: "annual", toolA: "pallyy", toolB: "cloud-campaign", note: "Exact +$10/set & +$10/user vs unlimited-user brand tiers." },
  { slug: "metricool-1-to-10-brands", title: "Freelancer scaling 1 to 10 client brands", channelsFrom: 6, channelsTo: 40, seatsFrom: 1, seatsTo: 2, brandsFrom: 1, brandsTo: 10, billingCycle: "annual", toolA: "metricool", toolB: "buffer", note: "Brand bundle economics vs pure per-channel multiplication." },
  { slug: "sendible-18-to-36-profiles", title: "Mid-size agency doubling 18 to 36 profiles", channelsFrom: 18, channelsTo: 36, seatsFrom: 5, seatsTo: 5, brandsFrom: 3, brandsTo: 6, billingCycle: "annual", toolA: "sendible", toolB: "loomly", note: "Compare unlimited users against 3-user bundle caps." },
  { slug: "loomly-3-to-6-users", title: "Crossing Loomly's 3-user Starter cap", channelsFrom: 12, channelsTo: 12, seatsFrom: 3, seatsTo: 6, brandsFrom: 2, brandsTo: 2, billingCycle: "annual", toolA: "loomly", toolB: "social-champ", note: "Seat limit jumps can trigger sudden plan tier upgrades." },
  { slug: "vista-social-15-to-30-profiles", title: "Vista Social 15 to 30 profile jump", channelsFrom: 15, channelsTo: 30, seatsFrom: 2, seatsTo: 3, brandsFrom: 3, brandsTo: 6, billingCycle: "annual", toolA: "vista-social", toolB: "socialpilot", note: "Two agency tiers compared on annual budget." },
  { slug: "later-1-to-3-sets", title: "Ecommerce multi-store: 1 to 3 social sets", channelsFrom: 8, channelsTo: 24, seatsFrom: 1, seatsTo: 3, brandsFrom: 1, brandsTo: 3, billingCycle: "annual", toolA: "later", toolB: "planoly", note: "Visual commerce scheduling across multiple storefronts." },
  { slug: "socialbee-10-to-25-profiles", title: "Evergreen content team crossing 10 profiles", channelsFrom: 10, channelsTo: 25, seatsFrom: 1, seatsTo: 3, brandsFrom: 1, brandsTo: 5, billingCycle: "annual", toolA: "socialbee", toolB: "contentstudio", note: "Profile & workspace caps across annual bundles." },
  { slug: "hypefury-2-to-8-platforms", title: "Creator adding X, LinkedIn, Threads & more", channelsFrom: 2, channelsTo: 8, seatsFrom: 1, seatsTo: 1, brandsFrom: 1, brandsTo: 1, billingCycle: "annual", toolA: "hypefury", toolB: "buffer", note: "Pure platform-count scaling for solo operators." },
  { slug: "zoho-social-1-to-5-brands", title: "Small business group growing 1 to 5 brands", channelsFrom: 8, channelsTo: 30, seatsFrom: 1, seatsTo: 3, brandsFrom: 1, brandsTo: 5, billingCycle: "annual", toolA: "zoho-social", toolB: "metricool", note: "Compare entry brand pricing when expanding locations." },
  { slug: "statusbrew-3-to-6-users", title: "Approval team scaling past 3 seats", channelsFrom: 10, channelsTo: 10, seatsFrom: 3, seatsTo: 6, brandsFrom: 1, brandsTo: 1, billingCycle: "annual", toolA: "statusbrew", toolB: "sprout-social", note: "Bundled approval seats vs pure $199/seat pricing." },
  { slug: "napoleoncat-2-to-6-users", title: "Moderation squad growing 2 to 6 users", channelsFrom: 10, channelsTo: 10, seatsFrom: 2, seatsTo: 6, brandsFrom: 1, brandsTo: 1, billingCycle: "annual", toolA: "napoleoncat", toolB: "agorapulse", note: "Compare inbox pricing as customer reply volume rises." },
  { slug: "oss-postiz-30-ch", title: "Self-hosted Postiz vs Buffer at 30 channels", channelsFrom: 30, channelsTo: 30, seatsFrom: 5, seatsTo: 5, brandsFrom: 5, brandsTo: 5, billingCycle: "annual", toolA: "postiz", toolB: "buffer", note: "$0 license cost; weigh VPS & API approval time separately." },
  { slug: "oss-mixpost-agency", title: "Self-hosted Mixpost Lite vs Sendible", channelsFrom: 24, channelsTo: 24, seatsFrom: 4, seatsTo: 4, brandsFrom: 4, brandsTo: 4, billingCycle: "annual", toolA: "mixpost", toolB: "sendible", note: "Compare cloud agency convenience vs self-hosting ops." },
  { slug: "oss-socioboard-enterprise", title: "SocioBoard OSS vs Hootsuite for 8 seats", channelsFrom: 20, channelsTo: 20, seatsFrom: 8, seatsTo: 8, brandsFrom: 4, brandsTo: 4, billingCycle: "annual", toolA: "socioboard", toolB: "hootsuite", note: "Contrast zero license fee against $9,504/yr seat spend." },
  { slug: "monthly-vs-annual-buffer", title: "Monthly flexibility vs annual on 12 channels", channelsFrom: 12, channelsTo: 12, seatsFrom: 3, seatsTo: 3, brandsFrom: 3, brandsTo: 3, billingCycle: "monthly", toolA: "buffer", toolB: "hypefury", note: "20% monthly premium check for seasonal campaigns." },
  { slug: "client-approvals-20-reviewers", title: "15 reviewers approving 4 brands (client sign-off)", channelsFrom: 16, channelsTo: 16, seatsFrom: 3, seatsTo: 15, brandsFrom: 4, brandsTo: 4, billingCycle: "annual", toolA: "planable", toolB: "hootsuite", note: "Unlimited-user workspaces avoid paying full seat fees for approvers." },
  { slug: "solo-creator-3-to-6-ch", title: "Solo creator outgrowing 3 free channels", channelsFrom: 3, channelsTo: 6, seatsFrom: 1, seatsTo: 1, brandsFrom: 1, brandsTo: 1, billingCycle: "annual", toolA: "buffer", toolB: "publer", note: "First paid transition once free account caps hit." },
];

export const cliffScenarios: CliffScenario[] = rawScenarios.filter(
  (s) => items.some((i) => i.slug === s.toolA) && items.some((i) => i.slug === s.toolB),
);

export const guideMetas: GuideMeta[] = [
  {
    slug: "social-scheduler-pricing-models-2026",
    title: "Social Media Scheduler Pricing Models in 2026: Channels, Seats, and Brand Tiers",
    titleZh: "2026 年社媒排期软件计费模式对比：按频道、按席位与按品牌打包",
    summary: "Compare all four billing units using verified 2026 official pricing pages—and spot hidden seat, client approval, and API add-on fees.",
    summaryZh: "基于 2026 年官网实查定价，梳理四类社媒排期软件计费规则，避开席位、审批与接口附加费。",
    readMinutes: 9,
    updatedAt: "2026-12-20",
  },
  {
    slug: "per-seat-vs-per-channel-pricing-traps",
    title: "Per-Seat vs Per-Channel Pricing: Avoiding Sudden Social Team Bill Spikes",
    titleZh: "按席位计费还是按频道计费：避免团队扩编引发账单骤增",
    summary: "Exact break-even math showing when unlimited-user plans like Buffer, Sendible, or Planable beat $79–$199/seat suites.",
    summaryZh: "算清什么时候不限成员数的按频道或按工作区方案，远比每位 79 至 199 美元的席位方案划算。",
    readMinutes: 8,
    updatedAt: "2026-12-20",
  },
  {
    slug: "agency-multi-brand-social-budget-guide",
    title: "Multi-Brand Agency Social Budgeting from 3 to 20 Client Workspaces",
    titleZh: "代理机构多品牌社媒预算参考：从 3 个到 20 个客户工作区",
    summary: "Compare Cloud Campaign, Planable, Sendible, Metricool, and Pallyy when onboarding new client brands and external approvers.",
    summaryZh: "面向同时服务多名客户的代理机构，对比按品牌扩展与外部客户审稿成本。",
    readMinutes: 9,
    updatedAt: "2026-12-20",
  },
  {
    slug: "social-scheduler-migration-rfp-checklist",
    title: "Social Scheduler Migration & API Approval RFP Checklist for 2026",
    titleZh: "社媒排期软件迁移与接口采购检查清单（2026 版）",
    summary: "Check token re-auth rules, Reels/TikTok direct publishing, client approvals, and history export before locking annual billing.",
    summaryZh: "签下年付合同前，逐项核查账号授权失效、短视频直发权限、客户审批与历史贴文导出。",
    readMinutes: 8,
    updatedAt: "2026-12-20",
  },
];

export const publicPaths: string[] = [
  "/",
  "/compare",
  "/budget",
  "/guides",
  "/pricing",
  "/submit",
  ...items.map((i) => `/tools/${i.slug}`),
  ...comparisonPairs.map((p) => `/compare/${p.slug}`),
  ...cliffScenarios.map((s) => `/budget/${s.slug}`),
  ...guideMetas.map((g) => `/guides/${g.slug}`),
];
