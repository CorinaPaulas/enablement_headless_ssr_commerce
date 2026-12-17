import { RecommendationProvider } from "@/components/providers/providers";
import { fetchCoveoStaticState } from "@/lib/fetch-coveo-static-state";
import { RecommendationSlot } from "@/lib/recommendations";
import RecommendationCarousel from "./recommendation-carousel";

// Server component: fetches the given slots and renders a carousel for each, in order.
// Usage: <RecommendationSlots slots={["alsoBoughtCart"]} url="/cart" />
export default async function RecommendationSlots({ slots, url }: { slots: RecommendationSlot[]; url?: string }) {
  const { staticState, navigatorContext } = await fetchCoveoStaticState("recommendationEngineDefinition", {
    recommendationsSlots: slots,
    url,
  });

  return (
    <RecommendationProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
      {slots.map((slot) => (
        <RecommendationCarousel key={slot} slot={slot} />
      ))}
    </RecommendationProvider>
  );
}
