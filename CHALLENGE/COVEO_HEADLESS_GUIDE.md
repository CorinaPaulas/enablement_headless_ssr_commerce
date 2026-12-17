# Coveo Headless Commerce with Next.js (SSR): a guide to this codebase

This guide explains how this storefront is built, in the order you would build it yourself from scratch, and how to extend it. It assumes you know React and Next.js but have never used Coveo Headless.

- **Stack:** Next.js 14 (App Router), React 18, Tailwind, `@coveo/headless-react` 2.4.x (built on `@coveo/headless` 3.24).
- **What the app does:** a sports storefront with a home page (recommendations plus a product grid), search, product listing pages, a product page, and a cart. All pages are rendered on the server, then made interactive in the browser.

---

## 1. Key ideas

Read this section first. Everything else builds on these ideas.

| Term                                     | What it means here                                                                                                                                                                                                                                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Coveo Headless**                       | A JavaScript library that talks to Coveo's Commerce API and keeps the results in a state store. It has no UI: you write the React components.                                                                                                                                                           |
| **`@coveo/headless-react/ssr-commerce`** | The React bindings for Headless commerce, with server-side rendering support. Everything in this app is imported from here.                                                                                                                                                                             |
| **Controller**                           | One feature of the commerce page, such as the product list, sort, pagination, facets, search box or cart. Each controller has a **state** (data to render) and **methods** (actions such as `sortBy()` or `toggleSelect()`). You declare controllers with `define*()` functions such as `defineSort()`. |
| **Engine definition**                    | The engine is the object that sends requests to Coveo and stores the results. `defineCommerceEngine(config)` returns four _engine definitions_, one per kind of page (see the next table).                                                                                                              |
| **Static state**                         | The result of running an engine on the server: a serializable snapshot of every controller's state. It is produced by `fetchStaticState()` and passed to the browser as a prop.                                                                                                                         |
| **Hydration**                            | In the browser, the provider rebuilds a live engine from the static state, so controllers get their `methods` and can react to clicks. Before hydration, `methods` is `undefined`; this is why the code is full of `methods?.`.                                                                         |
| **Provider**                             | A React context component built with `buildProviderWithDefinition(definition)`. It takes the static state and makes the controller hooks work for everything inside it.                                                                                                                                 |
| **Hooks**                                | `engineDefinition.controllers` exposes one hook per controller, named `use` + the controller key with a capital letter. `productList` becomes `useProductList()`, `alsoBoughtCart` becomes `useAlsoBoughtCart()`. Each hook returns `{ state, methods }`.                                               |
| **Context**                              | Who is shopping and where: `language`, `country`, `currency`, and `view.url` (the URL of the current page). Coveo uses the view URL to decide which listing page or configuration applies.                                                                                                              |
| **Navigator context**                    | Browser details sent with every request: the visitor ID (`clientId`), page URL, referrer and user agent. On the server these come from the request headers and cookies.                                                                                                                                 |
| **Merchandising Hub (CMH)**              | The Coveo admin UI where merchandisers configure listing pages, recommendation slots, search rules and facets. Many "why is this empty?" problems are solved there, not in code.                                                                                                                        |
| **Tracking ID**                          | Identifies this storefront in Coveo analytics. Clicks, product views, cart changes and purchases are sent as events tagged with it.                                                                                                                                                                     |
| **Slot ID**                              | The ID of a recommendation slot configured in the Merchandising Hub. Each slot defines which strategy (for example "frequently bought together") fills it.                                                                                                                                              |

### The four engine definitions

| Definition                       | Used for                                                                                  | Pages in this app                             |
| -------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------- |
| `searchEngineDefinition`         | A query typed by the user, plus results, facets, sort and pagination                      | `/search`, and the "All products" grid on `/` |
| `listingEngineDefinition`        | A product listing page (a category page) defined in the Merchandising Hub, matched by URL | `/listing/[slug]`                             |
| `recommendationEngineDefinition` | Recommendation slots                                                                      | carousels on `/` and `/cart`                  |
| `standaloneEngineDefinition`     | Pages with no result list that still need the cart, search box or analytics               | the header (search box), `/cart`, `/product`  |

Not every controller works with every engine definition. For example, `defineRecommendations` only works with the recommendation engine, `defineDidYouMean` is search only, and `defineProductList`, `defineFacetGenerator`, `defineSort` and `definePagination` are for search and listing pages. TypeScript reports an error if you use a hook in the wrong provider.

---

## 2. How one page request flows

```mermaid
sequenceDiagram
    participant B as Browser
    participant M as middleware.ts
    participant P as page.tsx (server)
    participant F as fetchCoveoStaticState()
    participant C as Coveo Commerce API
    participant R as Provider + components (browser)

    B->>M: GET /listing/paddleboards
    M->>M: set coveo_visitorId cookie, x-href header
    M->>P: request continues
    P->>F: fetchCoveoStaticState("listingEngineDefinition", { url: "/paddleboards" })
    F->>F: build navigator context, read cart cookie, build context
    F->>C: listing request (view URL https://sports.barca.group/paddleboards)
    C-->>F: products, facets, sort options, pagination
    F-->>P: staticState + navigatorContext
    P-->>B: HTML rendered from the static state
    B->>R: ListingProvider hydrates the engine
    R->>C: later requests (facet click, next page, sort) go straight from the browser
```

The important point: the first render is done on the server, with real products in the HTML. After hydration, the browser engine takes over and every interaction sends requests directly to Coveo.

---

## 3. Building it from scratch, step by step

Each step names the file in this repo that implements it.

### Step 1: Create the app and install Headless

```bash
npx create-next-app@14 my-store   # App Router, TypeScript, Tailwind
cd my-store
npm install @coveo/headless-react uuid
```

### Step 2: Get your Coveo credentials and put them in `.env`

You need these from your Coveo organization:

- **Organization ID**
- **Access token:** an API key or search token with _Search: Execute queries_ and _Analytics: Analytics data (Push)_ privileges. Because the variable starts with `NEXT_PUBLIC_`, the token is shipped to the browser, so it must be a public, search-only key (the _Anonymous search_ key template). See [Authenticate commerce requests](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/authenticate-commerce-requests.md).
- **Tracking ID** for analytics
- **View URL:** the base URL of your storefront as configured in Coveo (here `https://sports.barca.group/`)
- **Slot IDs** for each recommendation slot

File: [`.env`](.env) (not committed; a blank copy is in [`.env.example`](.env.example)).

```bash
NEXT_PUBLIC_COVEO_ORGANIZATION_ID=
NEXT_PUBLIC_COVEO_ACCESS_TOKEN=
NEXT_PUBLIC_COVEO_VIEW_URL=https://sports.barca.group/
NEXT_PUBLIC_COVEO_TRACKING_ID=
NEXT_PUBLIC_COVEO_SLOT_ID_ALSO_BOUGHT_CART=
NEXT_PUBLIC_COVEO_SLOT_ID_MOST_PURCHASED_HOME=
NEXT_PUBLIC_COVEO_LANGUAGE=en
NEXT_PUBLIC_COVEO_COUNTRY=US
NEXT_PUBLIC_COVEO_CURRENCY=USD
```

`NEXT_PUBLIC_*` values are inlined into the code at build time. Restart `npm run dev` after changing them.

### Step 3: Declare the engine configuration and the controllers

File: [`lib/commerce-engine-config.ts`](lib/commerce-engine-config.ts)

This is the heart of the app. It has two parts:

1. **`configuration`**: organization, access token, context (language, country, currency, view URL) and analytics tracking ID.
2. **`controllers`**: every feature the app uses, each under a key you choose. The key becomes the hook name.

```ts
export default {
  configuration: {
    organizationId: process.env.NEXT_PUBLIC_COVEO_ORGANIZATION_ID!,
    accessToken: process.env.NEXT_PUBLIC_COVEO_ACCESS_TOKEN!,
    context: { ...defaultContext, view: { url: process.env.NEXT_PUBLIC_COVEO_VIEW_URL! } },
    analytics: { trackingId: process.env.NEXT_PUBLIC_COVEO_TRACKING_ID! },
  },
  controllers: {
    cart: defineCart(), // useCart()
    context: defineContext(), // useContext()
    summary: defineSummary(), // useSummary(): result counts, page info
    productList: defineProductList(), // useProductList(): the products
    searchBox: defineSearchBox(), // useSearchBox(): search box on the search page
    standaloneSearchBox: defineStandaloneSearchBox({
      options: { redirectionUrl: "/search" }, // header search box that redirects to /search
    }),
    instantProducts: defineInstantProducts(), // products shown while typing
    parameterManager: defineParameterManager(), // syncs state with the URL (?q=, ?page=, facets)
    facetGenerator: defineFacetGenerator(), // facets configured in the Merchandising Hub
    sort: defineSort(),
    pagination: definePagination(),
    productView: defineProductView(), // sends the "product viewed" event
    ...recommendationControllers, // one per slot, see section 4.5
  },
} satisfies CommerceEngineDefinitionOptions;
```

### Step 4: Create the engine and export the hooks

File: [`lib/commerce-engine.ts`](lib/commerce-engine.ts)

```ts
export const engineDefinition = defineCommerceEngine(engineConfig);

export const {
  listingEngineDefinition,
  searchEngineDefinition,
  recommendationEngineDefinition,
  standaloneEngineDefinition,
} = engineDefinition;

export const { useCart, useProductList, useSort, usePagination /* ... */ } = engineDefinition.controllers;
```

Components import hooks from here, never from Coveo directly.

### Step 5: Identify the visitor and pass browser details

Files: [`middleware.ts`](middleware.ts) and [`lib/navigator-context-provider.ts`](lib/navigator-context-provider.ts)

- `middleware.ts` runs before every request. It creates a `coveo_visitorId` cookie (a UUID kept for a year) if missing, and copies the full request URL into an `x-href` header so server code can read it.
- `NextJsNavigatorContext` reads those values (plus `referer` and `user-agent`) from the request. `.marshal` turns them into a plain object that can be sent to the browser.

Without a stable visitor ID, analytics and personalized recommendations don't work, because Coveo can't tie events to a visitor.

### Step 6: Write one server helper that fetches static state

File: [`lib/fetch-coveo-static-state.ts`](lib/fetch-coveo-static-state.ts)

Every page calls `fetchCoveoStaticState(definition, options)`. It:

1. Builds the navigator context from the request and registers it with `setNavigatorContextProvider`.
2. Turns a relative `url` such as `/paddleboards` into an absolute view URL, using `NEXT_PUBLIC_COVEO_VIEW_URL`. **Coveo matches listing pages on the full URL**, so this matters.
3. Reads the cart from the cookie, so Coveo sees what the visitor already has (recommendations use this).
4. Enables the requested recommendation slots (only for the recommendation engine).
5. Calls `engineDefinition[definition].fetchStaticState({ controllers: { ...initial state... } })`. Initial state passed here:
   - `parameterManager.initialState.parameters`: query, page, sort and facets read from the URL
   - `cart.initialState.items`: cart contents
   - `context`: language, country, currency and view URL

It returns `{ staticState, navigatorContext }`.

### Step 7: Build a provider for each engine definition

File: [`components/providers/providers.tsx`](components/providers/providers.tsx)

```ts
"use client";
export const ListingProvider = buildProviderWithDefinition(listingEngineDefinition);
export const SearchProvider = buildProviderWithDefinition(searchEngineDefinition);
export const RecommendationProvider = buildProviderWithDefinition(recommendationEngineDefinition);
export const StandaloneProvider = buildProviderWithDefinition(standaloneEngineDefinition);
```

A page passes the static state to the matching provider. Hooks used inside that provider read from that engine.

### Step 8: Write pages (server components) that fetch, then render a provider

Every page follows the same pattern:

```tsx
// app/search/page.tsx
export default async function Search({ searchParams }) {
  const { deserialize } = buildParameterSerializer();
  const urlParameters = deserialize(await searchParams); // ?q=kayak&page=2 -> parameters

  const { staticState, navigatorContext } = await fetchCoveoStaticState("searchEngineDefinition", {
    urlParameters,
    url: "https://sports.barca.group/search",
  });

  return (
    <SearchProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
      <ParameterManager url={navigatorContext.location} />
      <FacetGenerator />
      <Sort />
      <ProductList />
      <Pagination />
    </SearchProvider>
  );
}

export const dynamic = "force-dynamic"; // always render per request (cookies, query)
```

Pages in this app:

| Route               | File                                                         | Engine definition                                                        |
| ------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| `/`                 | [`app/page.tsx`](app/page.tsx)                               | recommendation ("Hot" carousel) + search (all products grid with facets) |
| `/search`           | [`app/search/page.tsx`](app/search/page.tsx)                 | search                                                                   |
| `/listing/[slug]`   | [`app/listing/[slug]/page.tsx`](app/listing/[slug]/page.tsx) | listing                                                                  |
| `/product?id=…`     | [`app/product/page.tsx`](app/product/page.tsx)               | standalone (sends the product-view event)                                |
| `/cart`             | [`app/cart/page.tsx`](app/cart/page.tsx)                     | standalone (cart) + recommendation ("Also bought")                       |
| every page (header) | [`app/layout.tsx`](app/layout.tsx)                           | standalone (search box)                                                  |

A page can contain several providers. The home page has a `RecommendationProvider` and a `SearchProvider` side by side; each is a separate engine with its own state.

### Step 9: Write client components that use the hooks

Every component follows this shape:

```tsx
"use client";
import { useSort } from "@/lib/commerce-engine";

export default function Sort() {
  const { state, methods } = useSort(); // state is available immediately (from the static state)
  return (
    <select onChange={(e) => methods?.sortBy(/* ... */)}>
      {" "}
      {/* methods appear after hydration */}
      {state.availableSorts.map(/* ... */)}
    </select>
  );
}
```

Components in this app:

| Component                                                                                                          | Hook(s)                                        | What it does                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`components/product-list.tsx`](components/product-list.tsx)                                                       | `useProductList`                               | Product grid                                                                                                                                         |
| [`components/product-button-with-image.tsx`](components/product-button-with-image.tsx)                             | (receives `methods`)                           | Product card. On click it calls `methods.interactiveProduct({ options: { product } }).select()` to send the click event, then opens the product page |
| [`components/facets/facet-generator.tsx`](components/facets/facet-generator.tsx)                                   | `useFacetGenerator`                            | Renders each facet the Merchandising Hub returns, by type: regular, numeric range, hierarchical (category)                                           |
| [`components/facets/use-facet-state.ts`](components/facets/use-facet-state.ts)                                     | (subscribes to a facet controller)             | Facet controllers are sub-controllers, so they don't have their own hook. This helper subscribes to one and re-renders on change                     |
| [`components/sort.tsx`](components/sort.tsx)                                                                       | `useSort`                                      | Sort dropdown                                                                                                                                        |
| [`components/pagination.tsx`](components/pagination.tsx)                                                           | `usePagination`                                | Page numbers                                                                                                                                         |
| [`components/parameter-manager.tsx`](components/parameter-manager.tsx)                                             | `useParameterManager`                          | Two-way sync between controller state and the browser URL, so back/forward and reloads keep filters and pages                                        |
| [`components/search-box.tsx`](components/search-box.tsx)                                                           | `useStandaloneSearchBox`, `useInstantProducts` | Header search box with suggestions and instant products. On submit, `state.redirectTo` becomes `/search` and the component navigates there           |
| [`components/product-view.tsx`](components/product-view.tsx)                                                       | `useProductView`                               | Sends the product-view event once on the product page                                                                                                |
| [`components/recommendations/recommendation-carousel.tsx`](components/recommendations/recommendation-carousel.tsx) | `use<Slot>` (looked up by name)                | Any recommendation slot as a carousel                                                                                                                |
| [`components/recommendations/recommendation-slots.tsx`](components/recommendations/recommendation-slots.tsx)       | (server component)                             | Fetches the given slots and renders a carousel for each                                                                                              |
| [`components/cart/*`](components/cart/)                                                                            | `useCart` + the app's cart service             | Cart page, cart count, add-to-cart button                                                                                                            |

### Step 10: Keep the cart in two places

Coveo doesn't store carts; your store does. This app keeps two copies in sync:

1. **The store's cart**, simulated in [`lib/cart-actions.ts`](lib/cart-actions.ts) (Next.js server actions that store the cart in a `cart` cookie) and exposed to components by [`components/providers/server-cart-provider.tsx`](components/providers/server-cart-provider.tsx). In a real store this would be your commerce backend.
2. **The Headless cart** (`useCart`). Every change is mirrored here with `methods.updateItemQuantity({ productId, name, price, quantity })`. This sends the cart analytics events, and the cart contents feed recommendations such as "also bought". At checkout, `methods.purchase({ id, revenue })` sends the purchase event.

On each server render, `fetchCoveoStaticState` reads the cookie and passes it as `cart.initialState.items`, so both copies start in sync. Every item must have a `productId`; Headless rejects the initial state otherwise.

### Step 11: Send analytics events

Headless sends most events for you once the controllers are wired:

| Event                                         | Sent by                                                                             |
| --------------------------------------------- | ----------------------------------------------------------------------------------- |
| Search / listing / recommendation impressions | automatically, with each request                                                    |
| Product click                                 | `methods.interactiveProduct({ options: { product } }).select()` in the product card |
| Product view                                  | `useProductView().methods.view(product)` on the product page                        |
| Add / remove / quantity change                | `useCart().methods.updateItemQuantity(...)`                                         |
| Purchase                                      | `useCart().methods.purchase(...)`                                                   |

See [Event tracking with Headless (SSR)](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/event-tracking-with-headless-ssr.md).

---

## 4. How to extend the app

### 4.1 Add a controller (a new feature)

Example: "Did you mean" query corrections on the search page.

1. **Declare it** in [`lib/commerce-engine-config.ts`](lib/commerce-engine-config.ts):
   ```ts
   import { defineDidYouMean } from "@coveo/headless-react/ssr-commerce";
   // ...
   controllers: {
     // ...
     didYouMean: defineDidYouMean(),
   }
   ```
2. **Export the hook** in [`lib/commerce-engine.ts`](lib/commerce-engine.ts): add `useDidYouMean` to the destructured `engineDefinition.controllers`.
3. **Write a client component** that calls `useDidYouMean()` and renders from `state`, using `methods?.…` for actions. Check the controller's reference page for its exact state fields.
4. **Place it inside the right provider.** `DidYouMean` is search only, so put it in [`app/search/page.tsx`](app/search/page.tsx) inside `SearchProvider`.
5. **Pass initial state** in `fetchCoveoStaticState` only if the controller needs it (like `cart` or `parameterManager`). Most don't.

Controllers available in this version: `defineBreadcrumbManager` (active filters with "clear" buttons), `defineCart`, `defineContext`, `defineDidYouMean`, `defineFacetGenerator`, `defineFilterSuggestionsGenerator`, `defineInstantProducts`, `defineNotifyTrigger`, `definePagination`, `defineParameterManager`, `defineProductList`, `defineProductView`, `defineQueryTrigger`, `defineRecentQueriesList`, `defineRecommendations`, `defineRedirectionTrigger`, `defineSearchBox`, `defineSort`, `defineStandaloneSearchBox`, `defineSummary`.

To limit a search-and-listing controller to one kind of page, pass `{ listing: false }` or `{ search: false }` to its `define*()` call.

### 4.2 Add a listing page

Listing pages are driven by [`lib/listings.ts`](lib/listings.ts) and one dynamic route, [`app/listing/[slug]/page.tsx`](app/listing/[slug]/page.tsx).

1. **In the Merchandising Hub**, create the product listing page and its URL, for example `https://sports.barca.group/wetsuits`, with the rules that pick its products.
2. **In code**, add one line:
   ```ts
   export const listings = [
     // ...
     { slug: "wetsuits", label: "Wetsuits" },
   ] as const;
   ```

That's all. The header link appears automatically, `/listing/wetsuits` works, and the page sends `NEXT_PUBLIC_COVEO_VIEW_URL` + `wetsuits` to Coveo.

If a listing page shows 0 products, the URL sent to Coveo doesn't match a listing configured in the Merchandising Hub. The Commerce API answers 404, which Headless reports as "Client could not connect to the following URL".

### 4.3 Add or change search features

The search page is [`app/search/page.tsx`](app/search/page.tsx). Typical changes:

- **A new feature** (did you mean, active filters, recent queries): see 4.1.
- **Facets:** facets aren't declared in code. `defineFacetGenerator()` renders whichever facets the Merchandising Hub returns for that search or listing, so add, remove or reorder them there. To support a new facet type in the UI, add a `case` in [`components/facets/facet-generator.tsx`](components/facets/facet-generator.tsx) (types include `regular`, `numericalRange`, `hierarchical`, and `dateRange`).
- **Sort options:** also configured in the Merchandising Hub; [`components/sort.tsx`](components/sort.tsx) renders `state.availableSorts`.
- **Results per page, query rules, boosting:** configured in the Merchandising Hub for the search configuration.
- **A search box on another page:** the header uses `standaloneSearchBox`, which only redirects to `/search`. The search page itself would use `useSearchBox()` (already declared) inside `SearchProvider`.

### 4.4 Add an engine or a provider

The four engine definitions are the only kinds of engines. "Adding an engine" means using one of them on a new page:

1. Fetch its static state in a server page: `await fetchCoveoStaticState("listingEngineDefinition", { ... })`.
2. Wrap the components in the matching provider from [`components/providers/providers.tsx`](components/providers/providers.tsx).

You only need a new provider if you add a second engine _configuration_, for example a separate storefront with a different tracking ID or organization. In that case:

1. Create a second config file and call `defineCommerceEngine(otherConfig)` in a new module.
2. Export its definitions and hooks from that module.
3. Build providers for it with `buildProviderWithDefinition(...)`.
4. Keep its components separate: hooks from one engine definition don't work inside another engine's provider.

### 4.5 Add a recommendation slot

Recommendation slots are driven by [`lib/recommendations.ts`](lib/recommendations.ts).

1. **In the Merchandising Hub**, create the slot and copy its slot ID.
2. **In `.env`**, add `NEXT_PUBLIC_COVEO_SLOT_ID_VIEWED_TOGETHER_PDP=<slot id>`.
3. **In `lib/recommendations.ts`**, add the entry. Write the `process.env.NEXT_PUBLIC_…` name in full: Next.js only inlines variables it can see written in the code.
   ```ts
   export const recommendationSlots = {
     alsoBoughtCart: process.env.NEXT_PUBLIC_COVEO_SLOT_ID_ALSO_BOUGHT_CART,
     mostPurchasedHome: process.env.NEXT_PUBLIC_COVEO_SLOT_ID_MOST_PURCHASED_HOME,
     viewedTogetherPdp: process.env.NEXT_PUBLIC_COVEO_SLOT_ID_VIEWED_TOGETHER_PDP,
   } as const;
   ```
   [`lib/commerce-engine-config.ts`](lib/commerce-engine-config.ts) creates a `defineRecommendations({ options: { slotId } })` controller for every entry.
4. **On any page** (server component), render:
   ```tsx
   <RecommendationSlots slots={["viewedTogetherPdp"]} url="/product" />
   ```
   It fetches only the slots you list and renders a carousel for each, in order.

Some strategies need context to return products. "Also bought" needs cart items (the cart page shows it only when the cart isn't empty). Product-page strategies need the product being viewed. In this Headless version, `defineRecommendations` takes the product as a `productId` option set when the slot is declared, not per request, so seeding by the current product needs extra work; check the current approach in [Build recommendation interfaces (SSR)](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/build-product-discovery-interfaces/build-recommendation-interfaces-ssr.md).

### 4.6 Change language, country or currency

Edit `NEXT_PUBLIC_COVEO_LANGUAGE`, `NEXT_PUBLIC_COVEO_COUNTRY` and `NEXT_PUBLIC_COVEO_CURRENCY` in `.env`. They're read in `defaultContext` in [`lib/commerce-engine-config.ts`](lib/commerce-engine-config.ts). The combination must exist as a locale in your Coveo catalog configuration. To switch at runtime (a currency picker, for example), use `useContext().methods`.

---

## 5. File map

```
middleware.ts                         visitor ID cookie + x-href header
lib/
  commerce-engine-config.ts           Coveo config + all controller declarations
  commerce-engine.ts                  defineCommerceEngine, engine definitions, hooks
  fetch-coveo-static-state.ts         one helper every page uses to fetch static state
  navigator-context-provider.ts       browser details from request headers
  listings.ts                         list of listing pages (slug + label)
  recommendations.ts                  list of recommendation slots (key + slot ID)
  cart-actions.ts                     mock store cart, kept in a cookie (server actions)
components/
  providers/providers.tsx             one provider per engine definition
  providers/server-cart-provider.tsx  React context for the mock store cart
  recommendations/                    generic carousel + server component that fetches slots
  facets/                             facet generator and one component per facet type
  cart/                               cart page, count, link, add-to-cart button
  product-list.tsx, sort.tsx, pagination.tsx, search-box.tsx, parameter-manager.tsx, product-view.tsx
app/
  layout.tsx                          header (standalone engine: search box, listing links, cart)
  page.tsx                            home: recommendations + all products
  search/page.tsx                     search page
  listing/[slug]/page.tsx             every listing page
  product/page.tsx                    product page (product-view event)
  cart/page.tsx                       cart + "also bought"
```

---

## 6. Common pitfalls

- **`methods` is undefined.** It's always undefined on the server and before hydration. Use `methods?.` and render from `state`.
- **A hook throws or returns nothing.** The component isn't inside the provider for an engine that supports that controller.
- **Listing shows 0 products.** The view URL doesn't match a listing configured in the Merchandising Hub. URLs must be absolute; `fetchCoveoStaticState` takes care of that for relative paths.
- **Recommendations are empty.** The slot ID is wrong, the slot isn't enabled for that request, or the strategy needs context it didn't get (cart items, a product ID).
- **`.env` changes have no effect.** Restart the dev server; `NEXT_PUBLIC_*` values are inlined when the code is built.
- **"Check the initialState of buildCart".** A cart item is missing `productId`, `name`, `price` or `quantity`.
- **Analytics missing.** Check the tracking ID, that the `coveo_visitorId` cookie is set, and that the click, view, cart and purchase calls in section 3, step 11, are in place.
- **Old pages still served after deleting files.** Restart `npm run dev`; delete `.next` if type errors mention removed files.

---

## 7. Coveo documentation

| Topic                                                                                | Link                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Headless for commerce (overview)                                                     | https://docs.coveo.com/en/o52e9091/                                                                                                                                                                                                                       |
| Headless commerce usage with SSR (engine, definitions, providers, navigator context) | https://docs.coveo.com/en/obif0156/                                                                                                                                                                                                                       |
| Build recommendation interfaces (SSR)                                                | https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/build-product-discovery-interfaces/build-recommendation-interfaces-ssr.md |
| Event tracking with Headless (SSR)                                                   | https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/event-tracking-with-headless-ssr.md                                       |
| Authenticate commerce requests (API keys, search tokens)                             | https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/authenticate-commerce-requests.md                                                                                                                                                |
| Build commerce search pages (Merchandising Hub setup)                                | https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/build-commerce-search-pages/index.md                                                                                                                                             |
| Headless reference                                                                   | https://docs.coveo.com/en/headless/latest/reference/                                                                                                                                                                                                      |
| Official Next.js SSR commerce sample                                                 | https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-nextjs                                                                                                                                                                            |

The SSR commerce API is marked open beta in Coveo's docs, so names can change between versions. Some features in the docs need a newer Headless than this app uses (for example, spotlight content needs Headless 3.50 or later; this app has 3.24).
