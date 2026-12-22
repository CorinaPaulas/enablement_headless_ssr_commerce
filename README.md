# Coveo Headless Commerce Next.js (SSR) — Challenge Submission

**Author:** Corina Cristea  
**Branch:** `CorinaCristea_CoveoChallenge`  
**Organization ID:** `l9ijcpo5ercvoorg`  
**Tracking ID:** `corina_ca_en_market`  
**Market Context:** `en-CA-CAD` (View URL: `https://sports.barca.group/`)

---

## Submission Checklist

### Setup

- [x] **Organization ID and tracking ID updated.** `.env` / `.env.local` use organization ID `l9ijcpo5ercvoorg`, access token, and tracking ID `corina_ca_en_market`.
  - _Verification:_ Network requests point to `https://l9ijcpo5ercvoorg.org.coveo.com/rest/organizations/l9ijcpo5ercvoorg/commerce/v2` and analytics payloads contain `trackingId: "corina_ca_en_market"`.
- [x] **Trainer invited to your organization.** Invited `ndixit@coveo.com` as a member of the `Administrator` group in the Coveo Administration Console.
- [x] **Merchandising Hub items published.** Listing page (`backpacks`) and recommendation slot (`43403e58-25e7-4001-a7b0-048f99338d50`) are published and referenced in `.env.example`.
- [x] **Validation passes:** `npm run lint` passes with 0 warnings/errors and `npm run build` succeeds.

---

### Features & Test Instructions

#### [x] Task 1: Product Detail Page (PDP)

- **What was built:**
  - Implemented server-side product lookup at [`app/product/page.tsx`](app/product/page.tsx) that retrieves product details by ID before rendering.
  - Displays large responsive image, brand name, product title, SKU/ID, category breadcrumb hierarchy starting with Home, full description, and a large **Add to Cart** button.
  - Promotional pricing support: when `ec_promo_price` is present and lower than regular price, displays both with regular price struck through.
  - Safe fallback: missing or unknown IDs gracefully render a _"Product not found"_ card with a link back to the store without crashing the server.
  - Single analytics `ProductView` event dispatched via `StandaloneProvider` + `ProductView` controller.
  - Unified Add to Cart action updates both local store cart and Headless cart state.
- **Headless Controllers Used:** `defineProductView()` in standalone engine; server-side product search via `defineSearchEngine`.
- **Provider:** `<StandaloneProvider>` on PDP for analytics and header search; `<ServerCartProvider>` for cart actions.
- **How to test:**
  1. Open [`http://localhost:3000/product?id=OSBP_E663_BK`](http://localhost:3000/product?id=OSBP_E663_BK) (Adventure Pro Backpack) or [`http://localhost:3000/product?id=SBST_173A_RD`](http://localhost:3000/product?id=SBST_173A_RD) (Wave Rider Kids Soft Top).
  2. Verify that image, brand, title, SKU, category breadcrumbs, description, and large Add to Cart button are present.
  3. Click **Add to Cart** — observe the header cart count badge increments.
  4. Open browser DevTools Network tab and filter for `collect` / `commerce` to observe the `ec.productView` analytics payload.
  5. Test unknown ID fallback: open [`http://localhost:3000/product?id=unknown_id_999`](http://localhost:3000/product?id=unknown_id_999) and observe the clean "Product not found" card with "← Back to Store" button.
  6. Right-click and select **View page source** — confirm all product details and breadcrumbs are in the server-rendered HTML.

---

#### [x] Task 2: PDP Recommendations & Contextual Slot

- **What was built:**
  - Configured Merchandising Hub recommendation slot `43403e58-25e7-4001-a7b0-048f99338d50` (_Frequently Viewed Together_) using the viewed product context.
  - Declared `viewedTogetherPdp` in [`lib/recommendations.ts`](lib/recommendations.ts) and wired controller in [`lib/commerce-engine-config.ts`](lib/commerce-engine-config.ts).
  - Extended [`lib/fetch-coveo-static-state.ts`](lib/fetch-coveo-static-state.ts) to accept dynamic `productId` and pass it to Coveo recommendation controllers at request time.
  - Embedded recommendation carousel below product details using `<RecommendationSlots slots={["viewedTogetherPdp"]} url="/product" />`.
  - Empty slots return zero products and render nothing (no empty headers).
  - Clicking any recommendation card dispatches click analytics and navigates to that product's PDP.
- **Headless Controllers Used:** `defineRecommendations({ options: { slotId } })`.
- **Provider:** `<RecommendationProvider>` wrapping the PDP recommendations section.
- **Write-Up (Context Propagation & Trade-offs):**
  > **How the current product was passed to Coveo:**  
  > In Coveo Headless Commerce SSR, recommendation slot controllers are declared in `commerceEngineDefinition` options. To dynamically bind the viewed product ID on each incoming request without mutating global engine definitions, we pass `{ productId }` in the controller options override during static state fetching in [`lib/fetch-coveo-static-state.ts`](lib/fetch-coveo-static-state.ts) for the PDP route. On the client side, the initial recommendations static state hydrates directly into the `<RecommendationProvider>`, allowing the carousel to render fully on the server and remain reactive after hydration.
  >
  > **Trade-offs of this approach:**
  >
  > 1. _Performance & SEO (Advantage):_ Product recommendations are fetched server-side in parallel with product details, resulting in zero client-side layout shift (CLS) and full visibility in server HTML.
  > 2. _Declarative simplicity (Advantage):_ Reuses the existing `<RecommendationCarousel>` and `<RecommendationSlots>` components across pages.
  > 3. _Slot configuration binding (Trade-off):_ Slots configured in Merchandising Hub must support seed product strategies (`frequentlyViewedTogether` / `cartRecommendations`). If a product has sparse co-view history, the strategy relies on fallback models or returns empty, which our component safely handles by rendering nothing.
- **How to test:**
  1. Open [`http://localhost:3000/product?id=OSBP_E663_BK`](http://localhost:3000/product?id=OSBP_E663_BK).
  2. Scroll below product details to view the _"Frequently Viewed Together"_ carousel.
  3. Open a different product: [`http://localhost:3000/product?id=SBST_173A_RD`](http://localhost:3000/product?id=SBST_173A_RD).
  4. Notice that the carousel displays different recommendations tailored to the surfboard.
  5. Click any recommended product card to verify navigation to its PDP.
  6. View page source to confirm recommendation products are rendered in server HTML.

---

#### [x] Task 3: Recent Searches in Search Box

- **What was built:**
  - Added `recentQueriesList: defineRecentQueriesList({ options: { maxLength: 5 } })` controller to commerce engine config and exported `useRecentQueriesList` hook.
  - Updated [`components/search-box.tsx`](components/search-box.tsx) to show a _"Recent Searches"_ dropdown when the user focuses on the **empty** input field.
  - Displays up to 5 unique recent queries ordered newest first.
  - Clicking a recent query executes the search and navigates to `/search?q=...`.
  - Added **Clear** action to wipe recent queries.
  - Persisted recent queries in `localStorage` across page navigations and hard reloads.
  - Handled pre-hydration and client mounting state cleanly to prevent React SSR hydration mismatch warnings.
  - Seamless transition: as soon as the user starts typing, recent searches hide and instant suggestions/products appear.
- **Headless Controllers Used:** `defineRecentQueriesList`, `defineSearchBox`, `defineStandaloneSearchBox`.
- **Provider:** `<StandaloneProvider>` in header layout.
- **How to test:**
  1. Go to [`http://localhost:3000`](http://localhost:3000).
  2. Type `kayak` in the header search box and press Enter.
  3. Type `backpack` and press Enter.
  4. Type `paddle` and press Enter.
  5. Clear the text input completely and click into the empty search box.
  6. Observe the dropdown showing _"Recent Searches"_ with `paddle`, `backpack`, `kayak` in reverse chronological order.
  7. Click `kayak` — verify it immediately searches and redirects to `/search?q=kayak`.
  8. Click into the empty search box again and click **Clear** — verify the list is emptied.
  9. Hard refresh the page (`Cmd+R` / `F5`) and check browser console — verify zero React hydration warnings.

---

#### [x] Task 4: Result Summary & "No Results" State

- **What was built:**
  - Created [`components/summary.tsx`](components/summary.tsx): renders _"Showing X–Y of Z products"_ on listing/home pages and _"Showing X–Y of Z results for [query]"_ on search pages.
  - Created [`components/no-results.tsx`](components/no-results.tsx): renders a helpful empty state when 0 products match, including query repetition, actionable search suggestions, a **Clear active filters** button (calling `breadcrumbMethods?.deselectAll()`), and a **Browse all products** link.
  - Updated [`components/product-list.tsx`](components/product-list.tsx) to automatically render `<NoResults />` on empty results and an error banner on failed requests.
  - Updated [`components/sort.tsx`](components/sort.tsx) and [`components/pagination.tsx`](components/pagination.tsx) to hide when there are no products or an error occurs.
  - Both summary and no-results states are fully server-side rendered.
- **Headless Controllers Used:** `defineSummary()`, `defineBreadcrumbManager()`, `defineProductList()`.
- **Provider:** `<SearchProvider>` on `/search`, `<ListingProvider>` on `/listing/[slug]`, and `<SearchProvider>` on `/`.
- **How to test:**
  1. Open [`http://localhost:3000/search?q=kayak`](http://localhost:3000/search?q=kayak) — observe summary text: _"Showing 1–30 of 346 results for kayak"_.
  2. Change page with pagination — observe summary updates (e.g. _"Showing 31–60 of 346 results for kayak"_).
  3. Open [`http://localhost:3000/listing/paddleboards`](http://localhost:3000/listing/paddleboards) — observe summary text: _"Showing 1–30 of 96 products"_.
  4. Test No Results: open [`http://localhost:3000/search?q=nonexistentproduct12345`](http://localhost:3000/search?q=nonexistentproduct12345).
  5. Verify grid, sort, and pagination are replaced by the No Results card echoing the query and showing suggestions.
  6. Select a facet filter that yields 0 results — click **Clear active filters** and verify all facet filters are cleared.
  7. Check page source on both states to confirm server-side rendering.

---

#### [x] Task 5: Backpacks Listing Page with Merchandising Rules

- **What was built:**
  - Added `{ slug: "backpacks", label: "Backpacks" }` to [`lib/listings.ts`](lib/listings.ts), automatically establishing header navigation and routing under `/listing/backpacks`.
  - Configured Listing Page in Coveo Merchandising Hub for URL `https://sports.barca.group/backpacks`.
  - Merchandising Hub rules configured:
    1. **Filter Rule:** Includes only backpack products (`ec_category` contains `Backpack`).
    2. **Pin Rule:** Pinned **Adventure Pro Backpack** (`OSBP_E663_BK` / `CBBP_53EE_BK`) to position **#1**.
    3. **Boost Rule:** Boosted snowboard backpacks (`Ortovox`, `Dakine` / `OVBP_DFF6`, `DKBP_BAD9_BL`, `DKBP_82C9_WH`) with +100 pts so they rank immediately after position #1.
    4. **Bury Rule:** Buried ergonomic/commuter backpacks (`Thule`, `Burton` / `TLBP_1F6F`, `CBBP_3013_GN`, `BUBP_3585_RD`, `CBBP_7599_GN`) with -100 pts so they rank at the bottom of the list.
  - Zero client-side reordering in code: all sorting and ranking logic is driven entirely by Coveo Merchandising Hub.
  - Result summary, facets, and pagination seamlessly function on the new listing page.
- **Headless Controllers Used:** `defineProductList()`, `defineSummary()`, `defineFacetGenerator()`, `defineSort()`, `definePagination()`.
- **Provider:** `<ListingProvider>` on [`app/listing/[slug]/page.tsx`](app/listing/[slug]/page.tsx).
- **How to test:**
  1. Open [`http://localhost:3000/listing/backpacks`](http://localhost:3000/listing/backpacks) (or click **Backpacks** in the header navigation).
  2. Verify only backpacks are displayed (24 products total).
  3. Verify position **#1** is **Adventure Pro Backpack**.
  4. Verify positions **#2, #3, #4** are snowboard backpacks (_Alpine Guardian_, _Snowboard Luminary Backpack_, _Snowboarder Essential GearPack_).
  5. Scroll to the bottom of the list — verify ergonomic/commuter backpacks (_Urban Nomad_, _Urban Explorer_, _EcoCommute_, _Summit Tracker_, _Eco Hike Pro_) are ranked last.
  6. Select Brand or Material facets and verify products filter accordingly.
  7. View page source to confirm products and merchandising order are in the initial server HTML.

---

## Architecture: Engine Definitions & Providers

| Component                               | Headless Controllers                                                                                      | Provider                   | Purpose                                                                  |
| :-------------------------------------- | :-------------------------------------------------------------------------------------------------------- | :------------------------- | :----------------------------------------------------------------------- |
| **Header Search Box & Recent Searches** | `searchBox`, `standaloneSearchBox`, `instantProducts`, `recentQueriesList`                                | `<StandaloneProvider>`     | Global search entry point with suggestions & query history.              |
| **Product Detail Page (PDP)**           | `productView`                                                                                             | `<StandaloneProvider>`     | Analytics tracking for viewed products without search dependencies.      |
| **PDP Recommendations**                 | `viewedTogetherPdp` (`recommendations`)                                                                   | `<RecommendationProvider>` | Server-rendered contextual product carousels.                            |
| **Search Page (`/search`)**             | `productList`, `summary`, `facetGenerator`, `sort`, `pagination`, `breadcrumbManager`, `parameterManager` | `<SearchProvider>`         | Full-featured search grid with SSR static state hydration.               |
| **Listing Pages (`/listing/[slug]`)**   | `productList`, `summary`, `facetGenerator`, `sort`, `pagination`, `breadcrumbManager`, `parameterManager` | `<ListingProvider>`        | Category listing driven by Merchandising Hub view URLs.                  |
| **Cart Badge & Buttons**                | `cart`                                                                                                    | `<ServerCartProvider>`     | Synchronized cart state between local actions and Coveo headless engine. |

---

## Running the Project

```bash
# 1. Install dependencies
npm install

# 2. Run format & lint
npm run format
npm run lint

# 3. Build production bundle
npm run build

# 4. Start development server
npm run dev
```
