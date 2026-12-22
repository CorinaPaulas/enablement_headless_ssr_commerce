"use client";

import { useProductList, useSummary } from "@/lib/commerce-engine";
import ProductButtonWithImage from "./product-button-with-image";
import NoResults from "./no-results";

export default function ProductList() {
  const { state, methods } = useProductList();
  const { state: summaryState } = useSummary();

  if (summaryState.hasError) {
    return (
      <div className="w-full rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-800 shadow-sm my-6">
        <h3 className="text-xl font-bold mb-2">Unable to load products</h3>
        <p className="text-sm text-red-600 max-w-md mx-auto">
          We encountered an error while retrieving products from the server. Please check your connection or try again
          later.
        </p>
      </div>
    );
  }

  if (state.products.length === 0) {
    return <NoResults />;
  }

  return (
    <div className="w-full grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" aria-label="Product List">
      {state.products.map((product) => (
        <ProductButtonWithImage methods={methods} product={product} key={product.permanentid} />
      ))}
    </div>
  );
}
