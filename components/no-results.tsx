"use client";

import { useBreadcrumbManager, useSummary } from "@/lib/commerce-engine";
import Link from "next/link";

export default function NoResults() {
  const { state: summaryState } = useSummary();
  const { state: breadcrumbState, methods: breadcrumbMethods } = useBreadcrumbManager();

  const query = "query" in summaryState && typeof summaryState.query === "string" ? summaryState.query : "";
  const hasFilters = breadcrumbState.hasBreadcrumbs;

  return (
    <div className="w-full rounded-2xl border border-gray-200 bg-white p-8 md:p-12 text-center shadow-sm my-6">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600 mb-4">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="w-8 h-8"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
          />
        </svg>
      </div>

      <h3 className="text-2xl font-bold text-gray-900 mb-2">
        {query ? (
          <span>
            No results found for &ldquo;<span className="text-blue-600">{query}</span>&rdquo;
          </span>
        ) : (
          "No products match your criteria"
        )}
      </h3>

      <p className="text-gray-600 max-w-md mx-auto mb-6">
        We couldn&apos;t find any products matching your selection. Try adjusting your search or filters.
      </p>

      {/* Helpful suggestions */}
      <div className="bg-gray-50 rounded-xl p-5 max-w-md mx-auto text-left mb-8 border border-gray-100">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
          Suggestions to help you find what you need:
        </h4>
        <ul className="text-sm text-gray-600 space-y-1.5 list-disc list-inside">
          <li>Check for typos or misspellings.</li>
          <li>Try using fewer or more general keywords.</li>
          {hasFilters && <li>Clear active filters to expand your results.</li>}
          <li>Browse our product categories from the navigation bar.</li>
        </ul>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {hasFilters && (
          <button
            onClick={() => breadcrumbMethods?.deselectAll()}
            className="px-5 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors shadow-sm cursor-pointer"
          >
            Clear active filters
          </button>
        )}
        <Link
          href="/"
          className="px-5 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors shadow-sm"
        >
          ← Browse all products
        </Link>
      </div>
    </div>
  );
}
