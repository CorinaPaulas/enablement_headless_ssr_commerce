import { RecommendationProvider, SearchProvider } from "@/components/providers/providers";
import MostPurchasedRecommendations from "@/components/recommendations/most-purchased";
import ParameterManager from "@/components/parameter-manager";
import ProductList from "@/components/product-list";
import Sort from "@/components/sort";
import Pagination from "@/components/pagination";
import { fetchCoveoStaticState } from "@/lib/fetch-coveo-static-state";
import { buildParameterSerializer } from "@coveo/headless-react/ssr-commerce";
import FacetGenerator from "@/components/facets/facet-generator";

export default async function Home({ searchParams }: { searchParams: Promise<URLSearchParams> }) {
  const { deserialize } = buildParameterSerializer();
  const urlParameters = deserialize(await searchParams);

  // Recommendations carousel at the top, followed by the full catalog (empty-query search) below it.
  const [recommendations, catalog] = await Promise.all([
    fetchCoveoStaticState("recommendationEngineDefinition", {
      recommendationsSlots: ["mostPurchasedHome"],
      url: "https://sports.barca.group",
    }),
    fetchCoveoStaticState("searchEngineDefinition", {
      urlParameters,
      url: "https://sports.barca.group",
    }),
  ]);

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">Welcome to our commerce store</h2>

      <RecommendationProvider
        staticState={recommendations.staticState}
        navigatorContext={recommendations.navigatorContext.marshal}
      >
        <MostPurchasedRecommendations />
      </RecommendationProvider>

      <SearchProvider staticState={catalog.staticState} navigatorContext={catalog.navigatorContext.marshal}>
        <ParameterManager url={catalog.navigatorContext.location} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          <aside className="order-1 lg:col-span-1">
            <FacetGenerator />
          </aside>
          <section className="order-2 space-y-4 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-semibold text-gray-900">All products</h3>
              <Sort />
            </div>
            <ProductList />
            <div className="flex justify-end">
              <Pagination />
            </div>
          </section>
        </div>
      </SearchProvider>
    </div>
  );
}

export const dynamic = "force-dynamic";
