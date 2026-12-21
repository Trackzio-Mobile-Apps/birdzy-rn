/**
 * Subscription Plans Data (UI layer).
 * Plans: UI must use useSubscriptionPlansWithPrices() only. No getSubscriptionPlansForUI in components.
 */

/** Plan ID = product ID (e.g. lifetime_birdzy, yearly_birdzy_pack_half_price). */
export type PlanType = string;

export interface Plan {
  id: PlanType;
  title: string;
  price: string;
  subtitle?: string;
  badge?: string;
  description: string[];
  ctaLabel: string;
  recurring?: boolean;
}

export interface ComparisonFeature {
  feature: string;
  free: string;
  premium: string;
}

export const FREE_VS_PREMIUM_COMPARISON: ComparisonFeature[] = [
  {
    feature: "Identification",
    free: "30 photo, 10 sound, 10 questions",
    premium: "Unlimited",
  },
  {
    feature: "Collections",
    free: "2 collections, 50 birds",
    premium: "Unlimited",
  },
  {
    feature: "Details",
    free: "Images, calls & songs, overview",
    premium: "Full details",
  },
  { feature: "Feed", free: "1 post/day", premium: "Unlimited" },
  { feature: "Bird of the Day", free: "1/day", premium: "3/day" },
  { feature: "AI Chat", free: "5 queries/day", premium: "Unlimited" },
  { feature: "Recordings", free: "20", premium: "Unlimited" },
];
