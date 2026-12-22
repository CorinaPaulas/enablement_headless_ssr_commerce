"use client";

import { useSummary } from "@/lib/commerce-engine";

export default function Summary() {
  const { state } = useSummary();
  const { firstProduct, lastProduct, totalNumberOfProducts, hasProducts, hasError } = state;
  const query = "query" in state && typeof state.query === "string" ? state.query : "";

  if (hasError || !hasProducts || totalNumberOfProducts === 0) {
    return null;
  }

  const isRange = firstProduct !== lastProduct;
  const rangeText = isRange ? `${firstProduct}–${lastProduct}` : `${firstProduct}`;

  return (
    <div className="text-sm text-gray-600 font-medium">
      {query ? (
        <span>
          Showing <span className="font-semibold text-gray-900">{rangeText}</span> of{" "}
          <span className="font-semibold text-gray-900">{totalNumberOfProducts}</span> results for{" "}
          <span className="font-semibold text-gray-900">&ldquo;{query}&rdquo;</span>
        </span>
      ) : (
        <span>
          Showing <span className="font-semibold text-gray-900">{rangeText}</span> of{" "}
          <span className="font-semibold text-gray-900">{totalNumberOfProducts}</span>{" "}
          {totalNumberOfProducts === 1 ? "product" : "products"}
        </span>
      )}
    </div>
  );
}
