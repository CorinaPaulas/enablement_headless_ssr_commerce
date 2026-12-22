// lib/commerce-engine-config.ts
import {
  CommerceEngineDefinitionOptions,
  defineProductList,
  defineCart,
  defineSearchBox,
  defineRecommendations,
  defineContext,
  defineSummary,
  defineStandaloneSearchBox,
  defineInstantProducts,
  defineParameterManager,
  defineFacetGenerator,
  defineSort,
  definePagination,
  defineProductView,
  defineRecentQueriesList,
  defineBreadcrumbManager,
  ContextState,
} from "@coveo/headless-react/ssr-commerce";
import { RecommendationSlot, recommendationSlots } from "./recommendations";

// One recommendations controller per slot declared in lib/recommendations.ts.
const recommendationControllers = Object.fromEntries(
  Object.entries(recommendationSlots).map(([key, slotId]) => [
    key,
    defineRecommendations({ options: { slotId: slotId! } }),
  ]),
) as Record<RecommendationSlot, ReturnType<typeof defineRecommendations>>;

export const defaultContext: {
  language: string;
  country: string;
  currency: ContextState["currency"];
} = {
  language: process.env.NEXT_PUBLIC_COVEO_LANGUAGE || "en",
  country: process.env.NEXT_PUBLIC_COVEO_COUNTRY || "US",
  currency: (process.env.NEXT_PUBLIC_COVEO_CURRENCY || "USD") as ContextState["currency"],
};

export default {
  configuration: {
    organizationId: process.env.NEXT_PUBLIC_COVEO_ORGANIZATION_ID!,
    accessToken: process.env.NEXT_PUBLIC_COVEO_ACCESS_TOKEN!,
    context: {
      ...defaultContext,
      view: {
        url: process.env.NEXT_PUBLIC_COVEO_VIEW_URL!,
      },
    },
    analytics: {
      trackingId: process.env.NEXT_PUBLIC_COVEO_TRACKING_ID!,
    },
  },
  controllers: {
    cart: defineCart(),
    context: defineContext(),
    summary: defineSummary(),
    productList: defineProductList(),
    searchBox: defineSearchBox(),
    standaloneSearchBox: defineStandaloneSearchBox({
      options: { redirectionUrl: "/search" },
    }),
    instantProducts: defineInstantProducts(),
    parameterManager: defineParameterManager(),
    facetGenerator: defineFacetGenerator(),
    sort: defineSort(),
    pagination: definePagination(),
    productView: defineProductView(),
    recentQueriesList: defineRecentQueriesList({ options: { maxLength: 5 } }),
    breadcrumbManager: defineBreadcrumbManager(),
    ...recommendationControllers,
  },
} satisfies CommerceEngineDefinitionOptions;
