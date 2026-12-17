import React from "react";
import { fetchCoveoStaticState } from "@/lib/fetch-coveo-static-state";
import { StandaloneProvider } from "@/components/providers/providers";
import Cart from "@/components/cart/cart";
import RecommendationSlots from "@/components/recommendations/recommendation-slots";
import HideWhenCartEmpty from "@/components/cart/hide-when-cart-empty";
import { getCartCount } from "@/lib/cart-actions";

export default async function CartPage() {
  const [{ staticState, navigatorContext }, cartCount] = await Promise.all([
    fetchCoveoStaticState("standaloneEngineDefinition"),
    getCartCount(),
  ]);

  return (
    <>
      <StandaloneProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
        <Cart />
      </StandaloneProvider>
      {/* Only fetch and show recommendations when the cart has items; also hide them if the cart is emptied. */}
      {cartCount > 0 && (
        <HideWhenCartEmpty>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
            <RecommendationSlots slots={["alsoBoughtCart"]} url="/cart" />
          </div>
        </HideWhenCartEmpty>
      )}
    </>
  );
}

export const dynamic = "force-dynamic";
