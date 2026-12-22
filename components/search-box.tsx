"use client";

import { useInstantProducts, useRecentQueriesList, useStandaloneSearchBox } from "@/lib/commerce-engine";
import { useEffect, useState } from "react";
import InstantProducts from "./instant-product";
import { useRouter } from "next/navigation";

const RECENT_QUERIES_STORAGE_KEY = "coveo_recent_queries";

export default function SearchBox() {
  const router = useRouter();
  const standaloneSearchBox = useStandaloneSearchBox();
  const instantProducts = useInstantProducts();
  const recentQueriesList = useRecentQueriesList();

  const [isInputFocused, setIsInputFocused] = useState(false);

  // Sync recent queries from localStorage on mount after hydration
  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_QUERIES_STORAGE_KEY);
      if (saved) {
        const parsed: string[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          recentQueriesList.methods?.updateRecentQueries(parsed.slice(0, 5));
        }
      }
    } catch (e) {
      console.error("Failed to load recent queries from localStorage:", e);
    }
  }, [recentQueriesList.methods]);

  // Handle redirection to /search
  useEffect(() => {
    if (standaloneSearchBox.state.redirectTo === "/search") {
      const url = `${standaloneSearchBox.state.redirectTo}?q=${encodeURIComponent(standaloneSearchBox.state.value)}`;
      router.push(url);
      standaloneSearchBox.methods?.afterRedirection();
    }
  }, [standaloneSearchBox.state.redirectTo, standaloneSearchBox.state.value, router, standaloneSearchBox.methods]);

  const saveRecentQuery = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    try {
      const current = recentQueriesList.state.queries || [];
      const filtered = current.filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 5);
      localStorage.setItem(RECENT_QUERIES_STORAGE_KEY, JSON.stringify(updated));
      recentQueriesList.methods?.updateRecentQueries(updated);
    } catch (e) {
      console.error("Failed to save recent query:", e);
    }
  };

  const onSearchBoxInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    standaloneSearchBox.methods?.updateText(e.target.value);
    instantProducts.methods?.updateQuery(e.target.value);
  };

  const handleFocus = () => {
    setIsInputFocused(true);
  };

  const handleSubmit = () => {
    const q = standaloneSearchBox.state.value.trim();
    if (q) {
      saveRecentQuery(q);
    }
    standaloneSearchBox.methods?.submit();
    handleBlur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSubmit();
    }
  };

  const handleBlur = () => {
    setTimeout(() => {
      setIsInputFocused(false);
    }, 200);
  };

  const handleSelectSuggestion = (rawValue: string) => {
    saveRecentQuery(rawValue);
    standaloneSearchBox.methods?.selectSuggestion(rawValue);
    setIsInputFocused(false);
  };

  const handleSelectRecentQuery = (query: string) => {
    saveRecentQuery(query);
    standaloneSearchBox.methods?.updateText(query);
    router.push(`/search?q=${encodeURIComponent(query)}`);
    setIsInputFocused(false);
  };

  const handleClearRecentQueries = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      localStorage.removeItem(RECENT_QUERIES_STORAGE_KEY);
    } catch (err) {
      console.error(err);
    }
    recentQueriesList.methods?.clear();
  };

  const isQueryEmpty = standaloneSearchBox.state.value.trim().length === 0;
  const recentQueries = recentQueriesList.state.queries || [];
  const showRecentQueries = isInputFocused && isQueryEmpty && recentQueries.length > 0;
  const showSuggestions =
    isInputFocused &&
    !isQueryEmpty &&
    (standaloneSearchBox.state.suggestions.length > 0 || instantProducts.state.products.length > 0);

  return (
    <div className="flex flex-col relative">
      <div className="flex items-stretch w-full max-w-md">
        <input
          type="search"
          className="flex-1 bg-white border border-gray-200 border-r-0 px-4 py-2.5 rounded-l-lg rounded-r-none text-gray-900 placeholder-gray-500 shadow-sm transition-all duration-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-200 focus:outline-none"
          aria-label="searchbox"
          placeholder="Search products..."
          value={standaloneSearchBox.state.value}
          onChange={(e) => onSearchBoxInputChange(e)}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        <button
          onClick={handleSubmit}
          className="bg-blue-600 text-white px-4 border border-blue-600 rounded-r-lg rounded-l-none transition-all duration-200 hover:bg-blue-700 hover:border-blue-700 flex items-center justify-center cursor-pointer"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {/* Recent Searches Dropdown (when query is empty) */}
      {showRecentQueries && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-xl z-20 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-3.5 h-3.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                />
              </svg>
              Recent searches
            </span>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClearRecentQueries}
              className="text-xs text-gray-500 hover:text-red-600 font-medium transition-colors cursor-pointer"
            >
              Clear
            </button>
          </div>
          <ul className="py-1">
            {recentQueries.map((query, index) => (
              <li
                key={index}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelectRecentQuery(query)}
                className="px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-4 h-4 text-gray-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                    />
                  </svg>
                  <span>{query}</span>
                </div>
                <span className="text-xs text-gray-400">↵</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Suggestions and Instant Products Dropdown (when user types) */}
      {showSuggestions && (
        <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-[200%] min-w-[800px] bg-white border border-gray-200 rounded-lg shadow-xl z-10">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2 p-2">
            <div className="md:col-span-2 p-4 border-r border-gray-100">
              <h3 className="text-lg font-medium text-gray-900 mb-3">Suggestions</h3>
              <ul className="space-y-1">
                {standaloneSearchBox.state.suggestions.map((suggestion, index) => (
                  <li
                    key={index}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelectSuggestion(suggestion.rawValue)}
                    dangerouslySetInnerHTML={{ __html: suggestion.highlightedValue }}
                    className="text-base text-gray-700 hover:text-blue-600 hover:bg-blue-50 p-2 rounded cursor-pointer"
                  ></li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-3 p-4">{instantProducts.state.products.length > 0 && <InstantProducts />}</div>
          </div>
        </div>
      )}
    </div>
  );
}
