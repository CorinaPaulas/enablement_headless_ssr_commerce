import React from "react";
import { fetchCoveoStaticState } from "@/lib/fetch-coveo-static-state";
import { RecommendationProvider, StandaloneProvider } from "@/components/providers/providers";
import Cart from "@/components/cart/cart";
import AlsoBoughtRecommendations from "@/components/recommendations/also-bought";

export default async function CartPage() {
  const [{ staticState, navigatorContext }, recommendations] = await Promise.all([
    fetchCoveoStaticState("standaloneEngineDefinition"),
    fetchCoveoStaticState("recommendationEngineDefinition", {
      recommendationsSlots: ["alsoBoughtCart"],
      url: "/cart",
    }),
  ]);

  return (
    <>
      <StandaloneProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
        <Cart />
      </StandaloneProvider>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <RecommendationProvider
          staticState={recommendations.staticState}
          navigatorContext={recommendations.navigatorContext.marshal}
        >
          <AlsoBoughtRecommendations />
        </RecommendationProvider>
      </div>
    </>
  );
}

export const dynamic = "force-dynamic";
