// Listing pages shown in the header. Each `slug` becomes /listing/<slug> and is sent to Coveo as
// <NEXT_PUBLIC_COVEO_VIEW_URL>/<slug>, which must match a listing page configured in the Coveo Merchandising Hub.
// To add a listing, add an entry here: no new folder or page file is needed.
export const listings = [
  { slug: "paddleboards", label: "Paddleboards" },
  { slug: "kayaksncanoes", label: "Kayaks & Canoes" },
  { slug: "ski-accessories", label: "Ski Accessories" },
  { slug: "backpacks", label: "Backpacks" },
] as const;
