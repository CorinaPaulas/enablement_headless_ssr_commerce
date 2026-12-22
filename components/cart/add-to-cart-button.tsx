"use client";

import { Product, ProductList, Recommendations } from "@coveo/headless-react/ssr-commerce";
import { ShoppingCartIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { useCart } from "@/lib/commerce-engine";
import { useMockServerCartService } from "../providers/server-cart-provider";

export interface AddToCartButtonProps {
  product: Product;
  methods?: Omit<Recommendations, "state" | "subscribe"> | Omit<ProductList, "state" | "subscribe"> | undefined;
  size?: "small" | "large";
}

export default function AddToCartButton({ product, methods, size = "small" }: AddToCartButtonProps) {
  const { addToCart, isLoading } = useMockServerCartService();
  const coveoHeadlessCart = useCart();
  const [isAdding, setIsAdding] = useState(false);

  const handleAddToCart = async () => {
    setIsAdding(true);
    try {
      await addToCart(product);
      const effectivePrice =
        product.ec_promo_price !== null &&
        product.ec_promo_price !== undefined &&
        product.ec_promo_price < (product.ec_price ?? 0)
          ? product.ec_promo_price
          : product.ec_price!;

      // Update Coveo Headless Cart internal state, and send an analytics event
      coveoHeadlessCart.methods?.updateItemQuantity({
        productId: (product.ec_product_id ?? product.permanentid)!,
        name: product.ec_name!,
        price: effectivePrice,
        quantity: 1,
      });

      // Recommendation and product-list cards both expose interactiveProduct; only call it when present.
      methods?.interactiveProduct({ options: { product } }).select();
    } catch (error) {
      console.error("Failed to add to cart:", error);
    } finally {
      setIsAdding(false);
    }
  };

  if (size === "large") {
    return (
      <button
        onClick={handleAddToCart}
        disabled={isAdding || isLoading}
        aria-label="Add to cart"
        className="w-full sm:w-auto bg-blue-600 border border-blue-600 text-white hover:bg-blue-700 hover:border-blue-700 hover:shadow-lg font-semibold rounded-lg transition-all duration-200 ease-in-out flex items-center justify-center cursor-pointer transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:bg-blue-600 disabled:hover:text-white py-3 px-8 text-base shadow-sm"
      >
        <ShoppingCartIcon className="h-5 w-5 mr-2" />
        {isAdding ? "Adding to Cart..." : "Add to Cart"}
      </button>
    );
  }

  return (
    <button
      onClick={handleAddToCart}
      disabled={isAdding || isLoading}
      aria-label="Add to cart"
      className="bg-gray-100 border border-gray-300 text-gray-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 hover:shadow-md font-medium rounded-md transition-all duration-200 ease-in-out flex items-center cursor-pointer transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:bg-gray-100 disabled:hover:text-gray-700 disabled:hover:border-gray-300 py-0.5 px-2 text-xs"
    >
      <ShoppingCartIcon className="h-4 w-4 mr-1" />
      {isAdding ? "Adding..." : "Add"}
    </button>
  );
}
