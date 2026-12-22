// Recommendation slots available to the app. Each key becomes a Headless controller (and a `use<Key>` hook);
// the value is the slot ID from the Coveo Merchandising Hub.
// To add a slot: add an entry here, add its env var to .env, then render <RecommendationSlots slots={["yourKey"]} />.
// (Env vars must be referenced literally so Next.js can inline NEXT_PUBLIC_* values.)
export const recommendationSlots = {
  alsoBoughtCart: process.env.NEXT_PUBLIC_COVEO_SLOT_ID_ALSO_BOUGHT_CART,
  mostPurchasedHome: process.env.NEXT_PUBLIC_COVEO_SLOT_ID_MOST_PURCHASED_HOME,
  viewedTogetherPdp: process.env.NEXT_PUBLIC_COVEO_SLOT_ID_VIEWED_TOGETHER_PDP,
} as const;

export type RecommendationSlot = keyof typeof recommendationSlots;
