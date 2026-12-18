/**
 * Cliploom pricing, in one place. Everything on /pricing is derived from this file.
 *
 * Plans are sold through Whop. Each plan and period maps to a Whop plan id, and the prices
 * here must match the prices set on those Whop plans.
 */

export const pricingNotice =
  "Cliploom is in early access. Prices, credit amounts and plan limits may change before billing launches.";

export type BillingPeriod = {
  id: "monthly" | "yearly";
  label: string;
  months: number;
  /** Approximate saving shown on the period toggle; real prices live on each plan. */
  discount: number;
};

export const billingPeriods: BillingPeriod[] = [
  { id: "monthly", label: "Monthly", months: 1, discount: 0 },
  { id: "yearly", label: "Yearly", months: 12, discount: 0.3 },
];

export const defaultBillingPeriod: BillingPeriod["id"] = "yearly";

export type Plan = {
  id: string;
  name: string;
  tagline: string;
  monthlyPriceUsd: number;
  /** Billed once a year. Must match the yearly plan in Whop. */
  yearlyPriceUsd: number;
  creditsPerMonth: number;
  /** Credits you get for $1 when topping up on this plan. */
  topUpCreditsPerDollar: number;
  highlighted?: boolean;
  /** Whop plan ids. NEXT_PUBLIC_ variables must be read literally so Next can inline them. */
  whopPlanIds: Record<BillingPeriod["id"], string | undefined>;
};

export const plans: Plan[] = [
  {
    id: "creator",
    name: "Creator",
    tagline: "For posting a few shorts a week.",
    monthlyPriceUsd: 12,
    yearlyPriceUsd: 100,
    creditsPerMonth: 1000,
    topUpCreditsPerDollar: 80,
    whopPlanIds: {
      monthly: process.env.NEXT_PUBLIC_WHOP_PLAN_CREATOR_MONTHLY,
      yearly: process.env.NEXT_PUBLIC_WHOP_PLAN_CREATOR_YEARLY,
    },
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "For daily posting across a couple of channels.",
    monthlyPriceUsd: 29,
    yearlyPriceUsd: 243,
    creditsPerMonth: 3000,
    topUpCreditsPerDollar: 100,
    whopPlanIds: {
      monthly: process.env.NEXT_PUBLIC_WHOP_PLAN_PRO_MONTHLY,
      yearly: process.env.NEXT_PUBLIC_WHOP_PLAN_PRO_YEARLY,
    },
    highlighted: true,
  },
  {
    id: "studio",
    name: "Studio",
    tagline: "For running several channels at volume.",
    monthlyPriceUsd: 59,
    yearlyPriceUsd: 495,
    creditsPerMonth: 8000,
    topUpCreditsPerDollar: 120,
    whopPlanIds: {
      monthly: process.env.NEXT_PUBLIC_WHOP_PLAN_STUDIO_MONTHLY,
      yearly: process.env.NEXT_PUBLIC_WHOP_PLAN_STUDIO_YEARLY,
    },
  },
];

/** What a single step of making a video costs. The editor and the API charge from these rates. */
export type CreditCost = {
  id: "render" | "captions" | "script" | "voice" | "voice-own-key" | "clipper";
  service: string;
  unit: string;
  credits: number;
  available: boolean;
};

export const creditCosts: CreditCost[] = [
  { id: "render", service: "Video export, 1080p", unit: "per 1 min of video", credits: 10, available: true },
  { id: "captions", service: "Auto captions (speech to text)", unit: "per 1 min of video", credits: 10, available: true },
  { id: "script", service: "AI script", unit: "per script", credits: 5, available: true },
  { id: "voice", service: "Speechify text to speech", unit: "per 1,000 characters (approx. 1 min of audio)", credits: 30, available: true },
  { id: "voice-own-key", service: "ElevenLabs text to speech", unit: "with your own ElevenLabs key, billed by ElevenLabs", credits: 0, available: true },
  { id: "clipper", service: "AI Clipper analysis", unit: "per 10 min of source video", credits: 20, available: false },
];

export const creditRate = (id: CreditCost["id"]) => creditCosts.find((cost) => cost.id === id)!.credits;

/** Use is prorated and rounded up to a whole credit. */
export const voiceCredits = (text: string) => Math.max(1, Math.ceil((Array.from(text).length * creditRate("voice")) / 1000));

export const minuteCredits = (id: "render" | "captions", seconds: number) => Math.max(1, Math.ceil((seconds * creditRate(id)) / 60));

export const formatCredits = (credits: number) => `${credits.toLocaleString("en-US")} ${credits === 1 ? "credit" : "credits"}`;

/**
 * What a one-minute video of each type uses, for the "videos per plan" table.
 * `template` is a slug from template-catalog.ts; steps refer to `creditCosts` ids.
 */
export type VideoEstimate = {
  name: string;
  template: string;
  steps: { cost: CreditCost["id"]; quantity: number }[];
};

const narrated: VideoEstimate["steps"] = [{ cost: "script", quantity: 1 }, { cost: "voice", quantity: 1 }, { cost: "render", quantity: 1 }];

export const videoEstimates: VideoEstimate[] = [
  { name: "Fake text story", template: "fake-text", steps: narrated },
  { name: "Reddit story", template: "reddit-stories", steps: narrated },
  // Rounds are narrated with the user's own ElevenLabs key.
  { name: "Would you rather", template: "would-you-rather", steps: [{ cost: "script", quantity: 1 }, { cost: "voice-own-key", quantity: 1 }, { cost: "render", quantity: 1 }] },
  { name: "Video captioning", template: "auto-captions", steps: [{ cost: "captions", quantity: 1 }, { cost: "render", quantity: 1 }] },
  { name: "Roblox rant", template: "roblox-rants", steps: narrated },
  { name: "Quiz video", template: "quiz-trivia", steps: narrated },
];

/** The video the plan cards quote "about N videos" against: AI script and voiceover included, so a safe estimate. */
export const referenceVideo = videoEstimates.find((v) => v.template === "reddit-stories") ?? videoEstimates[0];

export function videoCredits(video: VideoEstimate) {
  return video.steps.reduce((sum, step) => {
    const cost = creditCosts.find((c) => c.id === step.cost);
    return sum + (cost ? cost.credits * step.quantity : 0);
  }, 0);
}

export function planFeatures(plan: Plan) {
  return [
    `${plan.creditsPerMonth.toLocaleString("en-US")} monthly credits`,
    `About ${Math.floor(plan.creditsPerMonth / videoCredits(referenceVideo))} one-minute videos`,
    "AI voiceovers and captions",
    "1080p video rendering",
    `Top up at ${plan.topUpCreditsPerDollar} credits per dollar`,
  ];
}

/** Top-up amounts offered on the billing page, in dollars. */
export const topUpAmountsUsd = [5, 10, 25, 50] as const;

export function findTopUp(amount: unknown) {
  return topUpAmountsUsd.find((a) => a === Number(amount));
}

/** There is no free plan: "none" means no active subscription. */
export function hasActivePlan(planId: string | null | undefined) {
  return plans.some((p) => p.id === planId);
}

export function findPlan(planId: unknown, periodId: unknown) {
  const plan = plans.find((p) => p.id === planId);
  const period = billingPeriods.find((p) => p.id === periodId);
  return plan && period ? { plan, period } : undefined;
}

export function priceForPeriod(plan: Plan, period: BillingPeriod) {
  const total = period.id === "yearly" ? plan.yearlyPriceUsd : plan.monthlyPriceUsd * period.months;
  return { perMonth: total / period.months, total };
}

export function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export const pricingFaq = [
  {
    question: "Is this pricing final?",
    answer: pricingNotice,
  },
  {
    question: "Is there a free plan?",
    answer: "You can build and preview videos without paying. Exporting them, AI scripts, voiceovers and captions need an active Creator, Pro or Studio plan. You can cancel any time.",
  },
  {
    question: "How do I cancel my plan?",
    answer:
      "You can cancel any time from your account. Your plan stays active until the end of the period you paid for and won't renew after that.",
  },
  {
    question: "How do 3-month and yearly billing work?",
    answer:
      "You pay for the whole period up front at a lower monthly rate. Your credits are still added every month.",
  },
  {
    question: "Will my unused credits carry over?",
    answer:
      "Monthly plan credits reset at the start of each month. Credits you buy as a top-up don't expire while your account is active.",
  },
  {
    question: "What if I need more credits?",
    answer:
      "Buy more credits from the billing page whenever you like, at your plan's rate: 80 credits per dollar on Creator, 100 on Pro and 120 on Studio. Or move to a bigger plan.",
  },
  {
    question: "How many videos can I make a month?",
    answer:
      "It depends on how long your videos are and which steps they use. The tables above show roughly how many one-minute videos of each type fit in each plan, and what each step costs.",
  },
  {
    question: "What happens if a render fails?",
    answer: "Failed steps don't use credits. When you retry, only the steps that still need to run are charged.",
  },
  {
    question: "How are credits counted?",
    answer:
      "By what you use, rounded up to a whole credit. A 30-second export uses 5 credits, and a short voiced message uses 1. Captions on narrated stories are included; Auto Captions for your own videos are charged by the minute.",
  },
  {
    question: "Can I use my own ElevenLabs voices?",
    answer:
      "Yes. Connect your ElevenLabs key in the editor and those voiceovers use no Cliploom credits. ElevenLabs bills you for them directly.",
  },
  {
    question: "Are there extra charges for voiceover, captions or exports?",
    answer: "No. Every step is paid for in credits at the rates in the table above. There are no other fees.",
  },
  {
    question: "Can I use my videos commercially?",
    answer:
      "Yes. You can post and monetize the videos you make. You're responsible for having the rights to anything you upload, such as gameplay footage, images or music.",
  },
];
