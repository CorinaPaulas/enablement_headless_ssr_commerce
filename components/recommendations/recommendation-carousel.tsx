"use client";

import { engineDefinition } from "@/lib/commerce-engine";
import { RecommendationSlot } from "@/lib/recommendations";
import ProductButtonWithImage from "../product-button-with-image";
import styles from "./recommendations.module.css";

type RecommendationHook = `use${Capitalize<RecommendationSlot>}`;

// Renders any recommendation slot declared in lib/recommendations.ts.
// Must be rendered inside a RecommendationProvider whose static state fetched this slot.
export default function RecommendationCarousel({ slot }: { slot: RecommendationSlot }) {
  const hookName = `use${slot.charAt(0).toUpperCase()}${slot.slice(1)}` as RecommendationHook;
  const { state, methods } = engineDefinition.controllers[hookName]();
  const products = state.products ?? [];

  if (products.length === 0) return null;

  return (
    <section className={styles.carousel}>
      <h3 className={styles.headline}>{state.headline}</h3>
      <ul className={styles.carouselContainer}>
        {products.map((product) => (
          <li key={product.ec_product_id} className={styles.productCard}>
            <ProductButtonWithImage methods={methods} product={product} compact />
          </li>
        ))}
      </ul>
    </section>
  );
}
