# Next steps: homework

You now have a working Coveo Headless commerce storefront. This homework adds five features to it. Each one makes you use a part of Headless you have only read about so far.

- **Deadline:** _Dec 24, 2026_
- **Submit:** _Create a PR on Github and send a link to your trainer_
- **Before you start:** read [COVEO_HEADLESS_GUIDE.md](COVEO_HEADLESS_GUIDE.md). It explains engine definitions, controllers, providers and static state, and it has step-by-step recipes for adding a controller and a recommendation slot.

Work in your own Coveo organization, not the shared training one (see the checklist at the end).

---

## General rules

These apply to every task and are part of the grade.

- **Server-side rendering must keep working.** Reload each page you changed and open _View page source_: the products, text and prices must be in the HTML, not only added later by the browser.
- **Handle the moment before hydration.** On the server and right after the page loads, a hook's `methods` is `undefined`. Use `methods?.something()` and render from `state`. Never write `methods!.`.
- **Put each component in the right provider.** A hook only works inside a provider whose engine supports that controller. In your PR description, say which provider each new component is in and why.
- **Don't commit secrets.** `.env` stays out of git, but add your orgId, trackingId, and recommendation slots in `.env.example`.
- **`npm run lint` passes** with no errors.
- **One PR (or one commit) per task**, with a short description: what you built and which controllers you used. Put the test steps for each task in the submission checklist at the end.

---

## Task 1: Build a proper product page (PDP)

### Goal

Replace the placeholder at [app/product/page.tsx](app/product/page.tsx) with a real product detail page. Today it only prints the ID, name and price from the URL and sends a product-view event.

### Requirements

- The page shows, at minimum: **image, name, brand, price, description**, and an **Add to Cart** button.
- If the product has a promotional price lower than the regular price (`ec_promo_price`), show both, with the regular price struck through.
- Show a breadcrumb from the product's category (`ec_category`), starting with a link to Home.
- The data is fetched **on the server**, so a hard reload of `/product?id=…` renders the full page without relying on the URL's `name` and `price` values.
- A missing or unknown `id` shows a clear "Product not found" message with a link back to the store. The page must not crash.
- The **product-view event** is still sent exactly once per page view.
- Adding to cart from the PDP updates both the store's cart and the Headless cart, the same way the product cards do.
- The layout works on mobile (one column) and desktop (image and details side by side).

### Hints

- This demo has no product database. One way to get the product's details is to search for it through Coveo on the server and keep the result whose `ec_product_id` matches. Think about what to search for so the right product is in the first page of results.
- [components/product-view.tsx](components/product-view.tsx) already sends the event. Keep using it, inside the `StandaloneProvider`.
- [components/cart/add-to-cart-button.tsx](components/cart/add-to-cart-button.tsx) is sized for product cards. You may need a larger version for the PDP without changing how the cards look.
- Product cards build the PDP link in [components/product-button-with-image.tsx](components/product-button-with-image.tsx). Product names can contain `&` or `#`. Check that those links still work.

---

## Task 2: Add a recommendation slot to the PDP

### Goal

Show a carousel of related products (for example "Frequently viewed together") below the product details on the PDP.

### Requirements

- A new recommendation slot is created in your organization's **Merchandising Hub**, with a strategy that uses the current product.
- The slot ID is added to `.env` as a new `NEXT_PUBLIC_COVEO_SLOT_ID_…` variable and to [lib/recommendations.ts](lib/recommendations.ts).
- The carousel appears below the product details and reuses the existing carousel component.
- **The recommendations depend on the product being viewed**: two different products show different recommendations.
- If the slot returns no products, nothing is shown (no empty heading).
- Clicking a recommended product sends a click event and opens that product's PDP.
- **Write-up (½ page, in your PR description):** explain how you passed the current product to Coveo and what trade-offs your approach has.

### Hints

- Follow section 4.5 of the guide to add the slot. `<RecommendationSlots slots={[...]} url="/product" />` renders it.
- The hard part is "depends on the product being viewed." In this project's Headless version, `defineRecommendations` takes a `productId` option when the slot is **declared**, not when the page is requested. Read the [recommendations docs](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/build-product-discovery-interfaces/build-recommendation-interfaces-ssr.md) and choose an approach. Several are valid. Justify yours.

---

## Task 3: Add recent searches to the search box

### Goal

When a visitor clicks into the empty header search box, show their last few searches so they can run one again with a single click.

### Requirements

- Clicking into the **empty** search box shows up to **5** recent searches, newest first, with no duplicates.
- Clicking a recent search runs it and opens the search page.
- A **Clear** link empties the list.
- **The list survives a page reload and navigation between pages.**
- Once the visitor starts typing, the existing suggestions and instant products are shown instead.
- The list is never rendered differently on the server and in the browser (no React hydration warnings in the console).

### Hints

- Use `defineRecentQueriesList`. Follow section 4.1 of the guide to add a controller. It works with the standalone engine that drives the header search box in [components/search-box.tsx](components/search-box.tsx).
- Its state has `queries`, and its methods include `executeRecentQuery(index)`, `clear()` and `updateRecentQueries(queries)`.
- The controller keeps the list in memory only, so it is lost on every page load. You need to store it somewhere (a cookie or `localStorage`) and give it back to the controller. A cookie can be read on the server and passed as initial state in [lib/fetch-coveo-static-state.ts](lib/fetch-coveo-static-state.ts). `localStorage` can only be read in the browser. Pick one and explain why in your PR.
- Check what happens after `executeRecentQuery()`: does the header box redirect to `/search` the same way submitting does?

---

## Task 4: Result summary and "no results" state

### Goal

Tell visitors how many products they are looking at, and show something helpful when nothing matches.

### Requirements

- Above the product grid on the **search page, listing pages and the home page grid**, show a summary such as **"Showing 31–60 of 420 products"**.
- On the search page, include the query: "Showing 1–30 of 52 results for **kayak**".
- When there are no results, replace the grid, sort and pagination with a **"no results" message** that:
  - repeats the query,
  - suggests what to try next (check the spelling, use fewer words, remove filters),
  - shows a **Clear filters** button if facets are selected,
  - shows a link back to the home page.
- When a request fails (for example the API is unreachable), show an error message instead of an empty page.
- The summary and the "no results" state are both in the server-rendered HTML.

### Hints

- `defineSummary()` is already in [lib/commerce-engine-config.ts](lib/commerce-engine-config.ts), and `useSummary` is already exported from [lib/commerce-engine.ts](lib/commerce-engine.ts). You don't need to add a controller for the summary.
- `useSummary().state` includes `firstProduct`, `lastProduct`, `totalNumberOfProducts`, `hasProducts`, `isLoading` and `hasError`.
- Write one component and reuse it on all three pages. For the query, look at what `useSearchBox` or `useParameterManager` can tell you, and remember that listing pages have no query.
- For **Clear filters**, look at `defineBreadcrumbManager`, or at the facet controllers you already have.

---

## Task 5: Add a "Backpacks" listing page with merchandising rules

### Goal

Add a new listing page that shows only backpacks, and control the order of its products with merchandising rules instead of code.

### Requirements

- A new product listing page is created in your organization's **Merchandising Hub**, with its own URL (for example `https://sports.barca.group/backpacks`).
- The page shows **only backpacks**: no other product type appears on any page of results.
- The **AdventurePro Backpack** is always the **first** product, whatever the sort's default ranking would be.
- Backpacks made **for snowboarders** appear **high** in the list (right after the AdventurePro Backpack).
- **Ergonomic** backpacks appear **last** in the list.
- The ordering is done in the Merchandising Hub, not in code: the app must not filter, sort or reorder products itself.
- The page is reachable from the header at `/listing/backpacks`, and its products are in the server-rendered HTML.
- The result summary and pagination from Task 4 work on this page too.

### Hints

- Follow section 4.2 of the guide. The code change is a single line in [lib/listings.ts](lib/listings.ts).
- Look at the product data first (for example `ec_category`, `ec_name`, `ec_description`) to decide which field identifies a backpack, a snowboarding backpack and an ergonomic one. Check that each rule matches the products you expect, and only those.
- In the listing page configuration, look at the difference between the rules that **select** products and the rules that **rank** them: pinning a product, boosting a group of products, and burying a group of products.
- Rules are applied to the default sort. Check what happens to your ordering when the visitor changes the sort, and mention it in your PR.
- After publishing a change in the Merchandising Hub, it can take a short while before the API returns the new order.

---

## Submission checklist

Copy this checklist into your PR submission (the README of your repository, or the message with your link) and fill it in.

### Setup

- [ ] **Organization ID and tracking ID updated.** `.env` uses **your own** organization's ID, access token and tracking ID, not the training values.
  - How to check: open the Network tab, run a search, and confirm the request URL contains your organization ID and the analytics events carry your tracking ID.
- [ ] **Trainer invited to your organization.** In the Coveo Administration Console, invite _ndixit@coveo.com_ as a member of `Administrator` group.
  - How to check: the trainer confirms they can open your organization.
- [ ] Every new Merchandising Hub item (listing pages, recommendation slots) is published, and its ID is in `.env.example`.
- [ ] `npm run lint` passes, and `npm run build` succeeds.

### Features

For each task, tick the box and write **step-by-step instructions I can follow to test the feature in your app**: which page to open, what to click or type, and what I should see. Cover every requirement listed in the task, including the edge cases (for example an unknown product ID, an empty result, or a reload). If a step needs the browser's DevTools (to see an analytics event or a request), say which tab to open and what to look for.

I will test your submission by following your steps only, so anything you don't describe can't earn marks.

- [ ] **Task 1: product page**
  - How to test:
    1. …
- [ ] **Task 2: PDP recommendations** (plus the write-up)
  - How to test:
    1. …
- [ ] **Task 3: recent searches**
  - How to test:
    1. …
- [ ] **Task 4: summary and no results**
  - How to test:
    1. …
- [ ] **Task 5: Backpacks listing page**
  - How to test:
    1. …

---

## Useful links

- [COVEO_HEADLESS_GUIDE.md](COVEO_HEADLESS_GUIDE.md): how this codebase works and how to extend it
- [Headless commerce usage with SSR](https://docs.coveo.com/en/obif0156/)
- [Build recommendation interfaces (SSR)](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/build-product-discovery-interfaces/build-recommendation-interfaces-ssr.md)
- [Event tracking with Headless (SSR)](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/event-tracking-with-headless-ssr.md)
- [Authenticate commerce requests](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/authenticate-commerce-requests.md)
- [Headless reference](https://docs.coveo.com/en/headless/latest/reference/)
