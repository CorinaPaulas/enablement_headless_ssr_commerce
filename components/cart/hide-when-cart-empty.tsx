"use client";

import { ReactNode } from "react";
import { useMockServerCartService } from "@/components/providers/server-cart-provider";

// Hides its children once the cart becomes empty (e.g. after the last item is removed on the cart page).
export default function HideWhenCartEmpty({ children }: { children: ReactNode }) {
  const { cartItems, isLoading } = useMockServerCartService();

  if (!isLoading && cartItems.length === 0) return null;

  return <>{children}</>;
}
