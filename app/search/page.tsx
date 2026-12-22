import ProductList from "@/components/product-list";
import { SearchProvider } from "@/components/providers/providers";
import FacetGenerator from "@/components/facets/facet-generator";
import { buildParameterSerializer } from "@coveo/headless-react/ssr-commerce";
import ParameterManager from "@/components/parameter-manager";
import Sort from "@/components/sort";
import Pagination from "@/components/pagination";
import Summary from "@/components/summary";
import { fetchCoveoStaticState } from "@/lib/fetch-coveo-static-state";

export default async function Search({ searchParams }: { searchParams: Promise<URLSearchParams> }) {
  const { deserialize } = buildParameterSerializer();
  const urlParameters = deserialize(await searchParams);

  const { staticState, navigatorContext } = await fetchCoveoStaticState("searchEngineDefinition", {
    urlParameters,
    url: "https://sports.barca.group/search",
  });

  return (
    <SearchProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
      <ParameterManager url={navigatorContext.location} />
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1 order-1 lg:order-1">
            <FacetGenerator />
          </div>

          <div className="lg:col-span-3 order-2 lg:order-2 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Search Results</h2>
                <Summary />
              </div>
              <Sort />
            </div>
            <ProductList />
            <div className="flex justify-end mt-6">
              <Pagination />
            </div>
          </div>
        </div>
      </div>
    </SearchProvider>
  );
}

export const dynamic = "force-dynamic";
